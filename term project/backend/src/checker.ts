import { config } from './config';
import { pool } from './db';
import { fetchProductState, VariantState } from './shopify/adapter';

// Deterministic change detector. No AI here: an alert is a plain comparison of the new
// snapshot with the previous one / the user's threshold.

interface WatchRow {
  id: number;
  user_id: number;
  variant_id: string;
  condition: 'back_in_stock' | 'price_below' | 'any_price_drop';
  threshold_cents: number | null;
  shop_domain: string;
  product_id: string;
  product_handle: string;
  product_title: string;
  variant_title: string;
  currency: string | null;
  start_price_cents: number;
  last_available: boolean | null;
  last_checked_at: Date | null;
}

const money = (cents: number, currency?: string | null) =>
  '$' + (cents / 100).toFixed(2) + (currency ? ' ' + currency : '');

export function evaluate(w: WatchRow, now: VariantState): string | null {
  const name = w.variant_title && w.variant_title !== 'Default Title' ? `${w.product_title} (${w.variant_title})` : w.product_title;
  const cur = now.currency ?? w.currency;
  switch (w.condition) {
    case 'back_in_stock':
      return w.last_available === false && now.available ? `Back in stock: ${name}` : null;
    case 'price_below':
      return w.threshold_cents != null && now.priceCents < w.threshold_cents
        ? `${name} is now ${money(now.priceCents, cur)} (your target: under ${money(w.threshold_cents, cur)})`
        : null;
    case 'any_price_drop':
      return now.priceCents < w.start_price_cents
        ? `Price drop: ${name} went from ${money(w.start_price_cents, cur)} to ${money(now.priceCents, cur)}`
        : null;
  }
}

// Per-store circuit breaker: 5 consecutive failures -> skip the store for 10 minutes.
const breaker = new Map<string, { fails: number; openUntil: number }>();
const storeOpen = (shop: string) => (breaker.get(shop)?.openUntil ?? 0) > Date.now();
function recordResult(shop: string, ok: boolean) {
  if (ok) return breaker.delete(shop);
  const b = breaker.get(shop) ?? { fails: 0, openUntil: 0 };
  b.fails++;
  if (b.fails >= 5) {
    b.openUntil = Date.now() + 10 * 60 * 1000;
    b.fails = 0;
  }
  breaker.set(shop, b);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>, tries = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err: any) {
      const retryable = !err?.status || err.status === 429 || err.status >= 500;
      if (i >= tries || !retryable) throw err;
      await sleep(500 * 2 ** i);
    }
  }
}

async function processWatch(w: WatchRow, state: VariantState | undefined) {
  if (!state) {
    // Variant removed from the store: keep the watch, record the check.
    await pool.query('UPDATE watch_rules SET last_checked_at = now() WHERE id = $1', [w.id]);
    return;
  }
  // First server check sets the baseline: the browser's snapshot may be in a different
  // currency/market than ours, so transition-based conditions start from this reading.
  const first = w.last_checked_at == null;
  const message = first && w.condition !== 'price_below' ? null : evaluate(w, state);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // triggered_at IS NULL guard makes the alert idempotent even if two checks overlap.
    const upd = await client.query(
      `UPDATE watch_rules SET last_price_cents = $2, last_available = $3, last_checked_at = now(),
         currency = COALESCE(currency, $4),
         start_price_cents = CASE WHEN $6::boolean THEN $2 ELSE start_price_cents END,
         triggered_at = CASE WHEN $5::boolean THEN now() ELSE triggered_at END
       WHERE id = $1 AND triggered_at IS NULL`,
      [w.id, state.priceCents, state.available, state.currency ?? null, message != null, first],
    );
    if (message && upd.rowCount) {
      await client.query('INSERT INTO alerts (user_id, rule_id, message, url) VALUES ($1, $2, $3, $4)', [
        w.user_id,
        w.id,
        message,
        `https://${w.shop_domain}/products/${encodeURIComponent(w.product_handle)}?variant=${w.variant_id}`,
      ]);
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

let running = false;

/** Check due watches (optionally only one user's, ignoring the interval). Returns products checked. */
export async function runCheck(opts: { userId?: number } = {}): Promise<number> {
  if (running && opts.userId == null) return 0;
  if (opts.userId == null) running = true;
  try {
    const params: unknown[] = [];
    let where = `triggered_at IS NULL AND shop_domain IS NOT NULL AND product_id IS NOT NULL`;
    if (opts.userId != null) {
      params.push(opts.userId);
      where += ` AND user_id = $1`;
    } else {
      params.push(config.checker.intervalMinutes);
      where += ` AND (last_checked_at IS NULL OR last_checked_at < now() - make_interval(mins => $1))`;
    }
    const { rows } = await pool.query<WatchRow>(`SELECT * FROM watch_rules WHERE ${where} ORDER BY id LIMIT 2000`, params);

    // One fetch per product, however many people watch it.
    const byProduct = new Map<string, WatchRow[]>();
    for (const w of rows) {
      const key = `${w.shop_domain}|${w.product_id}`;
      byProduct.set(key, [...(byProduct.get(key) ?? []), w]);
    }

    let checked = 0;
    for (const watches of byProduct.values()) {
      const { shop_domain: shop, product_id, product_handle } = watches[0];
      if (storeOpen(shop)) continue;
      try {
        const state = await withRetry(() => fetchProductState(shop, product_id, product_handle));
        recordResult(shop, true);
        checked++;
        for (const w of watches) await processWatch(w, state.get(w.variant_id));
      } catch (err) {
        recordResult(shop, false);
        // Store down or blocked: keep the last snapshot and send nothing.
        console.warn(`check failed for ${shop} product ${product_id}: ${(err as Error).message}`);
      }
      await sleep(250 + Math.random() * 500); // polite pacing + jitter between products
    }
    return checked;
  } finally {
    if (opts.userId == null) running = false;
  }
}

export function startChecker() {
  if (!config.checker.enabled) return;
  const tick = () => runCheck().catch((err) => console.error('checker run failed:', err));
  setTimeout(tick, 10_000);
  setInterval(tick, 60_000); // each run only picks watches whose interval has elapsed
  console.log(`Checker running (every ${config.checker.intervalMinutes} min per watch)`);
}
