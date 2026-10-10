import { apiRequest, getApiBaseUrl } from '@/api/client';
import { site } from '@/content/site';
import { ProductListSchema, type Product } from '@/schemas/product';

export type ProductsResult =
  { ok: true; products: Product[]; source: 'catalog' | 'api' } | { ok: false; error: string; products: Product[] };

export function getStaticProducts(): Product[] {
  return ProductListSchema.parse([...site.productList]);
}

export async function getProducts(): Promise<ProductsResult> {
  const fallback = getStaticProducts();
  if (!getApiBaseUrl()) {
    return { ok: true, products: fallback, source: 'catalog' };
  }
  try {
    const remote = await apiRequest<unknown>('/api/v1/products', { method: 'GET', timeoutMs: 6000, retries: 1 });
    const parsed = ProductListSchema.safeParse(remote);
    if (!parsed.success || parsed.data.length === 0) {
      return { ok: true, products: fallback, source: 'catalog' };
    }
    return { ok: true, products: parsed.data, source: 'api' };
  } catch {
    return { ok: false, error: 'Live product feed unavailable — showing confirmed catalog.', products: fallback };
  }
}
