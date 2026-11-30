import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth';
import { rateLimit } from '../rateLimit';
import { isValidShopDomain } from '../shopify/domain';
import { FetchError, safeFetchJson } from '../shopify/safeFetch';

export const productsRouter = Router();
const lookupLimiter = rateLimit(30, 10 * 60 * 1000, (req) => `u${req.user?.id}`);

const querySchema = z.object({ url: z.string().trim().min(1).max(2000) });

/** Accepts https://<store>/products/<handle>[...] (optionally /collections/x/products/<handle>). */
function parseProductUrl(raw: string): { shopDomain: string; handle: string } | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  const shopDomain = url.hostname.toLowerCase();
  if (!isValidShopDomain(shopDomain)) return null;
  const m = url.pathname.match(/\/products\/([^/?#]+)/);
  if (!m) return null;
  const handle = decodeURIComponent(m[1]).replace(/\.(js|json|oembed)$/, '');
  if (!/^[\p{L}\p{N}_-]{1,255}$/u.test(handle)) return null;
  return { shopDomain, handle };
}

// Reads a public Shopify product (/products/<handle>.js) through the SSRF-guarded client,
// so the web client can create watches on real products like the Chrome extension does.
productsRouter.get('/api/v1/products/lookup', requireAuth, lookupLimiter, async (req, res) => {
  const q = querySchema.safeParse(req.query);
  const target = q.success ? parseProductUrl(q.data.url) : null;
  if (!target) return res.status(400).json({ error: 'Enter an https:// Shopify product URL containing /products/<name>' });

  let data: any;
  try {
    data = await safeFetchJson(`https://${target.shopDomain}/products/${encodeURIComponent(target.handle)}.js`);
  } catch (err) {
    const status = err instanceof FetchError ? err.status : undefined;
    if (status === 404) return res.status(404).json({ error: 'Product not found on that store' });
    return res.status(502).json({ error: 'Could not read that store. Is it a Shopify store?' });
  }
  if (!data || !Array.isArray(data.variants) || !data.variants.length || data.id == null) {
    return res.status(422).json({ error: 'That page is not a Shopify product' });
  }

  res.json({
    shopDomain: target.shopDomain,
    product: {
      id: String(data.id),
      handle: String(data.handle ?? target.handle),
      title: String(data.title ?? '').slice(0, 200) || target.handle,
      variants: data.variants.slice(0, 250).map((v: any) => ({
        id: String(v.id),
        title: String(v.public_title || v.title || 'Default Title').slice(0, 200),
        priceCents: Number.isInteger(v.price) ? v.price : 0,
        available: v.available === true,
      })),
    },
  });
});
