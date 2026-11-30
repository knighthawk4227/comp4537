import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth } from '../auth';
import { isValidShopDomain } from '../shopify/domain';

export const rulesRouter = Router();

export const MAX_WATCHES_PER_USER = 50;

const bodySchema = z
  .object({
    inputText: z.string().trim().min(1).max(500),
    variantId: z.string().regex(/^\d{1,20}$/, 'variantId must be a numeric Shopify id'),
    condition: z.enum(['back_in_stock', 'price_below', 'any_price_drop']),
    thresholdCents: z.number().int().positive().max(100_000_000).nullish(),
    shopDomain: z.string().trim().toLowerCase().max(253).refine(isValidShopDomain, 'Invalid shop domain'),
    productId: z.string().regex(/^\d{1,20}$/),
    productHandle: z.string().max(255).regex(/^[\p{L}\p{N}_-]+$/u),
    productTitle: z.string().trim().min(1).max(200),
    variantTitle: z.string().trim().max(200),
    priceCents: z.number().int().nonnegative(),
    currency: z.string().regex(/^[A-Z]{3}$/).nullish(),
    available: z.boolean(),
  })
  .refine((r) => (r.condition === 'price_below' ? r.thresholdCents != null : true));

const COLUMNS = `id, input_text AS "inputText", variant_id AS "variantId", condition,
  threshold_cents AS "thresholdCents", shop_domain AS "shopDomain", product_handle AS "productHandle",
  product_title AS "productTitle", variant_title AS "variantTitle", currency,
  start_price_cents AS "startPriceCents", last_price_cents AS "lastPriceCents",
  last_available AS "lastAvailable", last_checked_at AS "lastCheckedAt",
  triggered_at AS "triggeredAt", created_at AS "createdAt"`;

rulesRouter.post('/api/v1/rules', requireAuth, async (req, res) => {
  const p = bodySchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid rule' });
  const r = p.data;
  const threshold = r.condition === 'price_below' ? r.thresholdCents : null;
  const userId = req.user!.id;

  const { rows: counts } = await pool.query('SELECT COUNT(*)::int AS n FROM watch_rules WHERE user_id = $1', [userId]);
  if (counts[0].n >= MAX_WATCHES_PER_USER) {
    return res.status(409).json({ error: `You can watch at most ${MAX_WATCHES_PER_USER} items. Remove one first.` });
  }
  const { rowCount: dup } = await pool.query(
    `SELECT 1 FROM watch_rules WHERE user_id = $1 AND shop_domain = $2 AND variant_id = $3
       AND condition = $4 AND threshold_cents IS NOT DISTINCT FROM $5 AND triggered_at IS NULL`,
    [userId, r.shopDomain, r.variantId, r.condition, threshold],
  );
  if (dup) return res.status(409).json({ error: 'You are already watching this.' });

  const { rows } = await pool.query(
    `INSERT INTO watch_rules (user_id, input_text, variant_id, condition, threshold_cents, shop_domain, product_id,
       product_handle, product_title, variant_title, currency, start_price_cents, last_price_cents, last_available)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12, $13)
     RETURNING ${COLUMNS}`,
    [
      userId,
      r.inputText,
      r.variantId,
      r.condition,
      threshold,
      r.shopDomain,
      r.productId,
      r.productHandle,
      r.productTitle,
      r.variantTitle,
      r.currency ?? null,
      r.priceCents,
      r.available,
    ],
  );
  res.status(201).json(rows[0]);
});

rulesRouter.get('/api/v1/rules', requireAuth, async (req, res) => {
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM watch_rules WHERE user_id = $1 ORDER BY id DESC`, [
    req.user!.id,
  ]);
  res.json(rows);
});

rulesRouter.delete('/api/v1/rules/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const { rowCount } = await pool.query('DELETE FROM watch_rules WHERE id = $1 AND user_id = $2', [id, req.user!.id]);
  if (!rowCount) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

rulesRouter.get('/api/v1/rules/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id as string);
  if (id == null) return res.status(400).json({ error: 'Invalid id' });
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM watch_rules WHERE id = $1 AND user_id = $2`, [
    id,
    req.user!.id,
  ]);
  if (!rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

// Only these fields may change; .strict() rejects anything else (user_id, prices, product…),
// which blocks mass assignment.
const patchSchema = z
  .object({
    inputText: z.string().trim().min(1).max(500).optional(),
    condition: z.enum(['back_in_stock', 'price_below', 'any_price_drop']).optional(),
    thresholdCents: z.number().int().positive().max(100_000_000).nullable().optional(),
  })
  .strict()
  .refine((b) => Object.keys(b).length > 0, 'Provide at least one of inputText, condition, thresholdCents');

rulesRouter.patch('/api/v1/rules/:id', requireAuth, async (req, res) => {
  const id = parseId(req.params.id as string);
  if (id == null) return res.status(400).json({ error: 'Invalid id' });
  const p = patchSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0].message });

  const { rows: current } = await pool.query(
    'SELECT input_text, condition, threshold_cents FROM watch_rules WHERE id = $1 AND user_id = $2',
    [id, req.user!.id],
  );
  if (!current[0]) return res.status(404).json({ error: 'Not found' });

  const condition = p.data.condition ?? current[0].condition;
  const threshold = condition === 'price_below' ? (p.data.thresholdCents ?? current[0].threshold_cents) : null;
  if (condition === 'price_below' && threshold == null) {
    return res.status(400).json({ error: 'thresholdCents is required for price_below' });
  }
  const inputText = p.data.inputText ?? current[0].input_text;

  // Changing a watch re-arms it from the latest known price.
  const { rows } = await pool.query(
    `UPDATE watch_rules SET input_text = $3, condition = $4, threshold_cents = $5, triggered_at = NULL,
       start_price_cents = COALESCE(last_price_cents, start_price_cents)
     WHERE id = $1 AND user_id = $2 RETURNING ${COLUMNS}`,
    [id, req.user!.id, inputText, condition, threshold],
  );
  res.json(rows[0]);
});
