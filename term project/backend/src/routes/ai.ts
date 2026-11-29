import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth';
import { AiProviderError, parseRuleWithProvider } from '../ai';
import { rateLimit } from '../rateLimit';

export const aiRouter = Router();
// AI calls cost money: cap per signed-in user (requireAuth runs first)
const aiLimiter = rateLimit(30, 10 * 60 * 1000, (req) => `u${req.user?.id}`);

const requestSchema = z.object({
  text: z.string().trim().min(1).max(500),
  product: z.object({
    title: z.string().max(200),
    variants: z
      .array(
        z.object({
          id: z.string().max(100),
          title: z.string().max(200),
          priceCents: z.number().int().nonnegative(),
          available: z.boolean(),
        }),
      )
      .min(1)
      .max(250),
  }),
  // Variant currently selected on the product page; a hint when the request names none.
  selectedVariantId: z.string().max(100).optional(),
});

const CONDITIONS = ['back_in_stock', 'price_below', 'any_price_drop'] as const;

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;

aiRouter.post('/api/v1/ai/parse-rule', requireAuth, aiLimiter, async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid request: text (max 500 chars) and product with 1-250 variants required' });
  const { text, product, selectedVariantId } = parsed.data;
  const selected = product.variants.some((v) => v.id === selectedVariantId) ? selectedVariantId : undefined;

  let raw: unknown;
  try {
    raw = await parseRuleWithProvider(text, product, selected);
  } catch (err) {
    console.error('AI provider error:', (err as Error).message);
    return res.status(502).json({ error: 'The AI service is unavailable right now. Please try again.' });
  }

  const ids = new Set(product.variants.map((v) => v.id));
  const ruleSchema = z
    .object({
      variantId: z.string().refine((id) => ids.has(id)),
      condition: z.enum(CONDITIONS),
      thresholdCents: z.number().int().positive().nullish(),
    })
    .refine((r) => (r.condition === 'price_below' ? r.thresholdCents != null : true));
  const result = ruleSchema.safeParse(raw);
  if (!result.success) {
    return res.status(422).json({ error: "Couldn't understand that rule — try rephrasing" });
  }

  const r = result.data;
  const rule = {
    variantId: r.variantId,
    condition: r.condition,
    thresholdCents: r.condition === 'price_below' ? r.thresholdCents! : null,
  };
  const title = product.variants.find((v) => v.id === rule.variantId)!.title;
  const what =
    rule.condition === 'price_below'
      ? `a price below ${money(rule.thresholdCents!)}`
      : rule.condition === 'any_price_drop'
        ? 'any price drop'
        : 'it to come back in stock';
  res.json({ rule, explanation: `Watching ${title} for ${what}` });
});
