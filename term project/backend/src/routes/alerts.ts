import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../auth';
import { rateLimit } from '../rateLimit';
import { runCheck } from '../checker';
import { agentProfile } from '../shopify/adapter';

export const alertsRouter = Router();

// UCP agent profile; Shopify stores fetch this URL to see what our agent supports.
alertsRouter.get('/.well-known/ucp/agent-profile.json', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=3600').json(agentProfile());
});

alertsRouter.get('/api/v1/alerts', requireAuth, async (req, res) => {
  const unseen = req.query.unseen === '1';
  const { rows } = await pool.query(
    `SELECT id, rule_id AS "ruleId", message, url, created_at AS "createdAt", seen_at AS "seenAt"
     FROM alerts WHERE user_id = $1 ${unseen ? 'AND seen_at IS NULL' : ''} ORDER BY id DESC LIMIT 50`,
    [req.user!.id],
  );
  res.json(rows);
});

// BIGSERIAL ids arrive as strings from pg; accept either form.
const seenSchema = z.object({ ids: z.array(z.coerce.number().int().positive()).min(1).max(100) });

alertsRouter.post('/api/v1/alerts/seen', requireAuth, async (req, res) => {
  const p = seenSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'ids required' });
  await pool.query('UPDATE alerts SET seen_at = now() WHERE user_id = $1 AND id = ANY($2) AND seen_at IS NULL', [
    req.user!.id,
    p.data.ids,
  ]);
  res.json({ ok: true });
});

// "Check now" for demos: checks this user's untriggered watches immediately.
const checkLimiter = rateLimit(5, 10 * 60 * 1000, (req) => `u${req.user?.id}`);
alertsRouter.post('/api/v1/rules/check-now', requireAuth, checkLimiter, async (req, res) => {
  const checked = await runCheck({ userId: req.user!.id });
  res.json({ checked });
});

// Re-arm a triggered watch from the current price/availability.
alertsRouter.post('/api/v1/rules/:id/rearm', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const { rowCount } = await pool.query(
    `UPDATE watch_rules SET triggered_at = NULL, start_price_cents = COALESCE(last_price_cents, start_price_cents)
     WHERE id = $1 AND user_id = $2`,
    [id, req.user!.id],
  );
  if (!rowCount) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});
