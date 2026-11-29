export interface Variant {
  id: string;
  title: string;
  priceCents: number;
  available: boolean;
}
export interface Product {
  title: string;
  variants: Variant[];
}
export class AiProviderError extends Error {}
export type ParseFn = (text: string, product: Product, selectedVariantId?: string) => Promise<unknown>;
