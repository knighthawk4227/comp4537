import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../auth';

export const rulesRouter = Router();

const bodySchema = z
  .object({
    inputText: z.string().trim().min(1).max(500),
    variantId: z.string().max(100),
    condition: z.enum(['back_in_stock', 'price_below', 'any_price_drop']),
    thresholdCents: z.number().int().positive().nullish(),
  })
  .refine((r) => (r.condition === 'price_below' ? r.thresholdCents != null : true));

rulesRouter.post('/api/v1/rules', requireAuth, async (req, res) => {
  const p = bodySchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid rule' });
  const r = p.data;
  const { rows } = await pool.query(
    `INSERT INTO watch_rules (user_id, input_text, variant_id, condition, threshold_cents)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, input_text AS "inputText", variant_id AS "variantId", condition, threshold_cents AS "thresholdCents", created_at AS "createdAt"`,
    [req.user!.id, r.inputText, r.variantId, r.condition, r.condition === 'price_below' ? r.thresholdCents : null],
  );
  res.status(201).json(rows[0]);
});

rulesRouter.get('/api/v1/rules', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, input_text AS "inputText", variant_id AS "variantId", condition, threshold_cents AS "thresholdCents", created_at AS "createdAt"
     FROM watch_rules WHERE user_id = $1 ORDER BY id DESC`,
    [req.user!.id],
  );
  res.json(rows);
});

rulesRouter.delete('/api/v1/rules/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const { rowCount } = await pool.query('DELETE FROM watch_rules WHERE id = $1 AND user_id = $2', [id, req.user!.id]);
  if (!rowCount) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});
