import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config';
import { pool } from './db';
import { attachUsageHeaders } from './usage';

export interface AuthUser {
  id: number;
  role: 'user' | 'admin';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const COOKIE_NAME = 'token';
export const COOKIE_MAX_AGE_MS = 60 * 60 * 1000;

export const cookieOptions = {
  httpOnly: true,
  secure: config.isProd,
  sameSite: 'lax' as const,
  path: '/',
};

export const BEARER_TTL = '30d';

export function signToken(user: AuthUser & { tokenVersion: number }, expiresIn: '1h' | typeof BEARER_TTL = '1h'): string {
  return jwt.sign({ sub: user.id, role: user.role, v: user.tokenVersion }, config.jwtSecret, { expiresIn });
}

// Browser web client uses the HttpOnly cookie; the Chrome extension sends `Authorization: Bearer <jwt>`.
function readToken(req: Request): string | undefined {
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7).trim() || undefined;
  return req.cookies?.[COOKIE_NAME];
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
    const id = Number(payload.sub);
    if (!Number.isInteger(id)) throw new Error('bad sub');
    // Re-check the DB: token must match the user's current token_version (bumped on password change)
    const { rows } = await pool.query('SELECT role, token_version FROM users WHERE id = $1', [id]);
    if (!rows[0] || rows[0].token_version !== payload.v) throw new Error('stale token');
    req.user = { id, role: rows[0].role };
  } catch {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  await attachUsageHeaders(req, res, req.user.id);
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  next();
}
