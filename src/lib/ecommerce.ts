import { auth } from './firebase';

export interface EcommerceConfigStatus {
  woocommerceConfigured: boolean;
  shopifyConfigured: boolean;
  wooStoreUrl: string | null;
  shopifyStoreDomain: string | null;
}

export interface EcommerceOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  total: string;
  currency: string;
  createdAt: string;
  itemsCount: number;
}

export interface EcommerceOverviewResult {
  configured: boolean;
  synced: boolean;
  storeOrigin?: string;
  totalOrders?: number;
  totalProducts?: number;
  pendingOrdersCount?: number;
  recentOrders?: EcommerceOrderSummary[];
  syncedAt?: string;
  reason?: string;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with a verified account to sync e-commerce stores.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function getEcommerceConfigStatus(): Promise<EcommerceConfigStatus> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/ecommerce/config-status', { headers });
  if (!resp.ok) {
    return {
      woocommerceConfigured: false,
      shopifyConfigured: false,
      wooStoreUrl: null,
      shopifyStoreDomain: null,
    };
  }
  return (await resp.json()) as EcommerceConfigStatus;
}

export async function fetchWooCommerceOverview(
  storeUrl?: string
): Promise<EcommerceOverviewResult> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/ecommerce/woocommerce/overview', {
    method: 'POST',
    headers,
    body: JSON.stringify({ storeUrl: storeUrl || '' }),
  });
  return (await resp.json()) as EcommerceOverviewResult;
}

export async function fetchShopifyOverview(
  storeDomain?: string
): Promise<EcommerceOverviewResult> {
  const headers = await getBearerHeaders();
  const resp = await fetch('/api/ecommerce/shopify/overview', {
    method: 'POST',
    headers,
    body: JSON.stringify({ storeDomain: storeDomain || '' }),
  });
  return (await resp.json()) as EcommerceOverviewResult;
}
