import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../db';
import { BEARER_TTL, COOKIE_MAX_AGE_MS, COOKIE_NAME, cookieOptions, requireAuth, signToken } from '../auth';
import { rateLimit } from '../rateLimit';

export const authRouter = Router();
const limiter = rateLimit(30, 15 * 60 * 1000);

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(100, 'Name is too long').optional(),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().max(200),
});

const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12);

authRouter.post('/api/v1/auth/register', limiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { name, email, password } = parsed.data;
  const hash = await bcrypt.hash(password, 12);
  try {
    // role is never taken from the request body: new accounts are always 'user'
    await pool.query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)', [name ?? null, email, hash]);
  } catch (err: any) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
    throw err;
  }
  res.status(201).json({ name: name ?? null, email, role: 'user' });
});

async function checkCredentials(body: unknown) {
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return null;
  const { email, password } = parsed.data;
  const { rows } = await pool.query('SELECT id, name, email, role, password_hash, token_version FROM users WHERE email = $1', [email]);
  const user = rows[0];
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  return user && ok ? user : null;
}

authRouter.post('/api/v1/auth/login', limiter, async (req, res) => {
  const user = await checkCredentials(req.body);
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });
  res.locals.userId = user.id;
  res.cookie(COOKIE_NAME, signToken({ id: user.id, role: user.role, tokenVersion: user.token_version }), { ...cookieOptions, maxAge: COOKIE_MAX_AGE_MS });
  res.json({ name: user.name, email: user.email, role: user.role });
});

// Token login for the Chrome extension: returns a longer-lived bearer token in the body.
// Revoked by changing the password (token_version bump), same as cookie sessions.
authRouter.post('/api/v1/auth/token', limiter, async (req, res) => {
  const user = await checkCredentials(req.body);
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });
  res.locals.userId = user.id;
  const token = signToken({ id: user.id, role: user.role, tokenVersion: user.token_version }, BEARER_TTL);
  res.json({ token, email: user.email, role: user.role });
});

authRouter.post('/api/v1/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);
  res.json({ ok: true });
});

authRouter.get('/api/v1/auth/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.user!.id]);
  if (!rows[0]) return res.status(401).json({ error: 'Not authenticated' });
  res.json(rows[0]);
});

const changePasswordSchema = z.object({
  currentPassword: z.string().max(200),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(200),
});

authRouter.post('/api/v1/auth/change-password', requireAuth, limiter, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
  const { currentPassword, newPassword } = parsed.data;
  const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);
  if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }
  const hash = await bcrypt.hash(newPassword, 12);
  // Bumping token_version invalidates every previously issued token (all other sessions)
  const upd = await pool.query(
    'UPDATE users SET password_hash = $1, token_version = token_version + 1 WHERE id = $2 RETURNING role, token_version',
    [hash, req.user!.id],
  );
  // Refresh: give this session a new token with the new version
  res.cookie(
    COOKIE_NAME,
    signToken({ id: req.user!.id, role: upd.rows[0].role, tokenVersion: upd.rows[0].token_version }),
    { ...cookieOptions, maxAge: COOKIE_MAX_AGE_MS },
  );
  res.json({ ok: true });
});
