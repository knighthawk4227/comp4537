import { config } from '../config';
import { FetchError, safeFetchJson } from './safeFetch';

// The only module that talks to Shopify stores. Primary source is the store's public
// UCP catalog endpoint (/api/ucp/mcp, get_product); fallback is the Ajax product API
// (/products/{handle}.js). Both are normalised to price-in-cents + availability per variant.

export interface VariantState {
  priceCents: number;
  available: boolean;
  currency?: string;
}
export type ProductState = Map<string, VariantState>; // keyed by numeric variant id

export const UCP_VERSION = '2026-08-25';

const numericId = (gidOrId: unknown) => String(gidOrId ?? '').match(/(\d+)$/)?.[1];

let rpcId = 0;
async function viaUcp(shop: string, productId: string): Promise<ProductState> {
  const body = JSON.stringify({
    jsonrpc: '2.0',
    id: ++rpcId,
    method: 'tools/call',
    params: {
      name: 'get_product',
      arguments: {
        meta: { 'ucp-agent': { profile: config.agentProfileUrl } },
        catalog: { id: `gid://shopify/Product/${productId}` },
      },
    },
  });
  const data: any = await safeFetchJson(`https://${shop}/api/ucp/mcp`, { method: 'POST', body });
  if (data?.error) throw new FetchError(`UCP error: ${String(data.error.message ?? data.error.code).slice(0, 200)}`);
  const variants = data?.result?.structuredContent?.product?.variants;
  if (!Array.isArray(variants)) throw new FetchError('UCP: no variants in response');
  const out: ProductState = new Map();
  for (const v of variants) {
    const id = numericId(v?.id);
    const amount = v?.price?.amount;
    if (!id || !Number.isInteger(amount)) continue;
    out.set(id, { priceCents: amount, available: v?.availability?.available === true, currency: v?.price?.currency });
  }
  if (!out.size) throw new FetchError('UCP: no usable variants');
  return out;
}

async function viaAjax(shop: string, handle: string): Promise<ProductState> {
  const data: any = await safeFetchJson(`https://${shop}/products/${encodeURIComponent(handle)}.js`);
  if (!Array.isArray(data?.variants)) throw new FetchError('Ajax: no variants');
  const out: ProductState = new Map();
  for (const v of data.variants) {
    const id = numericId(v?.id);
    if (!id || !Number.isInteger(v?.price)) continue;
    out.set(id, { priceCents: v.price, available: v.available === true });
  }
  return out;
}

export async function fetchProductState(shop: string, productId: string, handle: string): Promise<ProductState> {
  if (config.agentProfileUrl) {
    try {
      return await viaUcp(shop, productId);
    } catch (err) {
      console.warn(`UCP lookup failed for ${shop} product ${productId}: ${(err as Error).message}; using Ajax fallback`);
    }
  }
  return viaAjax(shop, handle);
}

export function agentProfile() {
  const cap = [{ version: UCP_VERSION }];
  return {
    ucp: {
      version: UCP_VERSION,
      capabilities: {
        'dev.ucp.shopping.catalog.search': cap,
        'dev.ucp.shopping.catalog.lookup': cap,
        'dev.shopify.catalog': cap,
      },
    },
  };
}
