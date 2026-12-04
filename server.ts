import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface FirebasePublicConfig {
  projectId?: string;
  authDomain?: string;
}

function loadFirebasePublicConfig(): { projectId: string; authDomain: string } {
  const envProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || '';
  const envAuthDomain = process.env.FIREBASE_AUTH_DOMAIN?.trim() || '';
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebasePublicConfig;
    return {
      projectId:
        envProjectId ||
        (typeof parsed.projectId === 'string' ? parsed.projectId.trim() : ''),
      authDomain:
        envAuthDomain ||
        (typeof parsed.authDomain === 'string' ? parsed.authDomain.trim() : ''),
    };
  } catch {
    return { projectId: envProjectId, authDomain: envAuthDomain };
  }
}

const { projectId: FIREBASE_PROJECT_ID, authDomain: FIREBASE_AUTH_DOMAIN } =
  loadFirebasePublicConfig();

interface VerifiedAuthUser {
  uid: string;
  email: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: VerifiedAuthUser;
}

// Cached Google securetoken X.509 certificates for Firebase Auth ID token verification
let cachedGoogleCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAtMs) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(8000) }
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch Google public certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedGoogleCerts = {
    certs,
    expiresAtMs: Date.now() + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(json) as T;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedAuthUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase projectId is not configured.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed bearer token.');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token header.');
  }

  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown signing certificate.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const sigBuf = Buffer.from(signatureB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  if (!verifier.verify(cert, sigBuf)) {
    throw new Error('Invalid token signature.');
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    exp?: number;
    iat?: number;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Token audience mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('Missing token subject.');
  }
  if (payload.email_verified !== true || !payload.email) {
    throw new Error('Verified email required.');
  }

  return { uid: payload.sub, email: payload.email.toLowerCase() };
}

async function requireVerifiedFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    req.authUser = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Invalid or expired authentication token.',
    });
  }
}

function isDisallowedHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  // Block raw IPv4 / IPv6 literals to mitigate SSRF against internal/link-local addresses
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    return true;
  }
  return false;
}

function normalizeSafeExternalOrigin(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 240) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  if (isDisallowedHostname(parsed.hostname)) {
    return null;
  }
  return parsed.origin;
}

interface EmailDispatchPayload {
  to: string;
  clientName: string;
  businessName: string;
  taskTitle: string;
  previousStatus: string;
  newStatus: string;
  subject: string;
  messageBody: string;
  senderName?: string;
  portalUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isWooConfigured(): boolean {
  return Boolean(
    process.env.WOO_CONSUMER_KEY &&
      process.env.WOO_CONSUMER_SECRET
  );
}

function isShopifyConfigured(): boolean {
  return Boolean(process.env.SHOPIFY_ADMIN_ACCESS_TOKEN);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.get('/api/notifications/config-status', (_req, res) => {
    const smtpConfigured = isSmtpConfigured();
    res.json({
      smtpConfigured,
      fromAddress: smtpConfigured ? (process.env.SMTP_FROM || process.env.SMTP_USER || null) : null,
    });
  });

  app.post('/api/notifications/send-email', async (req, res) => {
    const body = req.body as Partial<EmailDispatchPayload> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ dispatched: false, mode: 'email_failed', reason: 'Invalid request payload.' });
      return;
    }

    const to = typeof body.to === 'string' ? body.to.trim().toLowerCase() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 240) : '';
    const messageBody = typeof body.messageBody === 'string' ? body.messageBody.trim().slice(0, 3000) : '';
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim().slice(0, 120) : 'Client Workspace';
    const taskTitle = typeof body.taskTitle === 'string' ? body.taskTitle.trim().slice(0, 180) : 'Task Update';
    const newStatus = typeof body.newStatus === 'string' ? body.newStatus.trim().slice(0, 40) : 'Updated';
    const senderName = typeof body.senderName === 'string' && body.senderName.trim()
      ? body.senderName.trim().slice(0, 120)
      : 'Deskline Operations';
    const portalUrl = typeof body.portalUrl === 'string' ? body.portalUrl.trim().slice(0, 500) : '';

    if (!isValidEmailAddress(to) || !subject || !messageBody) {
      res.status(400).json({
        dispatched: false,
        mode: 'email_failed',
        reason: 'Recipient email, subject, and message body are required.',
      });
      return;
    }

    if (!isSmtpConfigured()) {
      res.json({
        dispatched: false,
        mode: 'portal_only',
        reason: 'Live status update delivered to the Shared Client Portal. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Secrets to also send external SMTP emails.',
      });
      return;
    }

    try {
      const port = Number(process.env.SMTP_PORT || '587');
      const secure = process.env.SMTP_SECURE === 'true' || port === 465;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const safeMessageHtml = escapeHtml(messageBody).replace(/\n/g, '<br />');
      const safePortalUrl = portalUrl && /^https?:\/\//i.test(portalUrl) ? portalUrl : '';

      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
          <div style="max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <div style="padding: 20px 24px; border-bottom: 1px solid #e2e8f0; background: #ffffff;">
              <div style="font-size: 12px; color: #64748b; margin-bottom: 4px;">${escapeHtml(businessName)} · Task Status Update</div>
              <h1 style="margin: 0; font-size: 18px; font-weight: 600; color: #0f172a;">${escapeHtml(taskTitle)}</h1>
            </div>
            <div style="padding: 24px;">
              <div style="margin-bottom: 16px; font-size: 13px; color: #334155;">
                <strong>Current Status:</strong> ${escapeHtml(newStatus)}
              </div>
              <div style="font-size: 14px; line-height: 1.6; color: #1e293b;">
                ${safeMessageHtml}
              </div>
              ${
                safePortalUrl
                  ? `<div style="margin-top: 24px;">
                      <a href="${escapeHtml(safePortalUrl)}" style="display: inline-block; padding: 10px 18px; background-color: #1d4ed8; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; border-radius: 6px;">Open Shared Client Portal</a>
                    </div>`
                  : ''
              }
            </div>
            <div style="padding: 16px 24px; border-top: 1px solid #e2e8f0; background: #f8fafc; font-size: 12px; color: #64748b;">
              Sent by ${escapeHtml(senderName)} via Deskline
            </div>
          </div>
        </div>
      `;

      const fromHeader = process.env.SMTP_FROM || `${senderName} <${process.env.SMTP_USER}>`;
      const info = await transporter.sendMail({
        from: fromHeader,
        to,
        subject,
        text: `${messageBody}${safePortalUrl ? `\n\nView Shared Client Portal: ${safePortalUrl}` : ''}`,
        html,
      });

      res.json({
        dispatched: true,
        mode: 'email_and_portal',
        messageId: info.messageId,
        reason: `Email sent to ${to} and status update published to Shared Client Portal.`,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'SMTP dispatch error';
      console.error('SMTP email dispatch error:', msg);
      res.json({
        dispatched: false,
        mode: 'email_failed',
        reason: `Portal updated; SMTP delivery failed (${msg}).`,
      });
    }
  });

  // WooCommerce & Shopify authenticated status + live sync proxy routes
  app.get('/api/ecommerce/config-status', requireVerifiedFirebaseAuth, (_req, res) => {
    const wooStoreUrl = process.env.WOO_STORE_URL?.trim() || null;
    const shopifyStoreDomain = process.env.SHOPIFY_STORE_DOMAIN?.trim() || null;
    res.json({
      woocommerceConfigured: isWooConfigured(),
      shopifyConfigured: isShopifyConfigured(),
      wooStoreUrl,
      shopifyStoreDomain,
    });
  });

  app.post('/api/ecommerce/woocommerce/overview', requireVerifiedFirebaseAuth, async (req, res) => {
    const body = req.body as { storeUrl?: unknown } | undefined;
    const rawUrl =
      typeof body?.storeUrl === 'string' && body.storeUrl.trim()
        ? body.storeUrl.trim()
        : process.env.WOO_STORE_URL?.trim() || '';

    const origin = normalizeSafeExternalOrigin(rawUrl);
    if (!origin) {
      res.status(400).json({
        configured: false,
        synced: false,
        reason: 'Provide a valid public HTTPS WooCommerce store URL (e.g., https://store.example.com).',
      });
      return;
    }

    if (!isWooConfigured()) {
      res.json({
        configured: false,
        synced: false,
        storeOrigin: origin,
        reason:
          'WooCommerce REST API secrets are not set yet. Add WOO_CONSUMER_KEY and WOO_CONSUMER_SECRET in Secrets to sync live WooCommerce orders and products.',
      });
      return;
    }

    const authToken = Buffer.from(
      `${process.env.WOO_CONSUMER_KEY}:${process.env.WOO_CONSUMER_SECRET}`
    ).toString('base64');

    try {
      const headers = {
        Authorization: `Basic ${authToken}`,
        Accept: 'application/json',
      };
      const [ordersResp, productsResp] = await Promise.all([
        fetch(`${origin}/wp-json/wc/v3/orders?per_page=5&orderby=date&order=desc`, {
          headers,
          signal: AbortSignal.timeout(10000),
        }),
        fetch(`${origin}/wp-json/wc/v3/products?per_page=1`, {
          headers,
          signal: AbortSignal.timeout(10000),
        }),
      ]);

      if (!ordersResp.ok) {
        res.status(502).json({
          configured: true,
          synced: false,
          storeOrigin: origin,
          reason: `WooCommerce API responded with HTTP ${ordersResp.status}. Verify store REST API permissions.`,
        });
        return;
      }

      const rawOrders = (await ordersResp.json()) as Array<{
        id?: number;
        number?: string;
        status?: string;
        total?: string;
        currency?: string;
        date_created?: string;
        line_items?: unknown[];
      }>;
      const totalOrders = Number(ordersResp.headers.get('x-wp-total') || rawOrders.length || 0);
      const totalProducts = productsResp.ok
        ? Number(productsResp.headers.get('x-wp-total') || 0)
        : 0;

      const recentOrders = (Array.isArray(rawOrders) ? rawOrders : []).slice(0, 5).map((o) => ({
        id: String(o.id ?? ''),
        orderNumber: String(o.number || o.id || ''),
        status: String(o.status || 'pending'),
        total: String(o.total || '0'),
        currency: String(o.currency || 'USD'),
        createdAt: String(o.date_created || ''),
        itemsCount: Array.isArray(o.line_items) ? o.line_items.length : 0,
      }));

      res.json({
        configured: true,
        synced: true,
        storeOrigin: origin,
        totalOrders,
        totalProducts,
        pendingOrdersCount: recentOrders.filter(
          (o) => o.status === 'processing' || o.status === 'pending' || o.status === 'on-hold'
        ).length,
        recentOrders,
        syncedAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(502).json({
        configured: true,
        synced: false,
        storeOrigin: origin,
        reason:
          error instanceof Error
            ? `WooCommerce sync failed: ${error.message}`
            : 'Unable to reach WooCommerce REST API.',
      });
    }
  });

  app.post('/api/ecommerce/shopify/overview', requireVerifiedFirebaseAuth, async (req, res) => {
    const body = req.body as { storeDomain?: unknown } | undefined;
    const rawDomain =
      typeof body?.storeDomain === 'string' && body.storeDomain.trim()
        ? body.storeDomain.trim()
        : process.env.SHOPIFY_STORE_DOMAIN?.trim() || '';

    const origin = normalizeSafeExternalOrigin(rawDomain);
    if (!origin) {
      res.status(400).json({
        configured: false,
        synced: false,
        reason: 'Provide a valid public HTTPS Shopify store domain (e.g., mybrand.myshopify.com).',
      });
      return;
    }

    if (!isShopifyConfigured()) {
      res.json({
        configured: false,
        synced: false,
        storeOrigin: origin,
        reason:
          'Shopify Admin API secret is not set yet. Add SHOPIFY_ADMIN_ACCESS_TOKEN in Secrets to sync live Shopify orders and products.',
      });
      return;
    }

    try {
      const headers = {
        'X-Shopify-Access-Token': process.env.SHOPIFY_ADMIN_ACCESS_TOKEN as string,
        Accept: 'application/json',
      };
      const apiBase = `${origin}/admin/api/2024-10`;
      const [ordersCountResp, productsCountResp, recentOrdersResp] = await Promise.all([
        fetch(`${apiBase}/orders/count.json?status=any`, {
          headers,
          signal: AbortSignal.timeout(10000),
        }),
        fetch(`${apiBase}/products/count.json`, {
          headers,
          signal: AbortSignal.timeout(10000),
        }),
        fetch(
          `${apiBase}/orders.json?status=any&limit=5&fields=id,name,financial_status,fulfillment_status,total_price,currency,created_at,line_items`,
          {
            headers,
            signal: AbortSignal.timeout(10000),
          }
        ),
      ]);

      if (!recentOrdersResp.ok) {
        res.status(502).json({
          configured: true,
          synced: false,
          storeOrigin: origin,
          reason: `Shopify Admin API responded with HTTP ${recentOrdersResp.status}. Verify store domain and Admin API read scopes.`,
        });
        return;
      }

      const ordersCountJson = ordersCountResp.ok
        ? ((await ordersCountResp.json()) as { count?: number })
        : { count: 0 };
      const productsCountJson = productsCountResp.ok
        ? ((await productsCountResp.json()) as { count?: number })
        : { count: 0 };
      const recentJson = (await recentOrdersResp.json()) as {
        orders?: Array<{
          id?: number;
          name?: string;
          financial_status?: string;
          fulfillment_status?: string | null;
          total_price?: string;
          currency?: string;
          created_at?: string;
          line_items?: unknown[];
        }>;
      };

      const rawOrders = Array.isArray(recentJson.orders) ? recentJson.orders : [];
      const recentOrders = rawOrders.slice(0, 5).map((o) => ({
        id: String(o.id ?? ''),
        orderNumber: String(o.name || o.id || ''),
        status: o.fulfillment_status || o.financial_status || 'open',
        total: String(o.total_price || '0'),
        currency: String(o.currency || 'USD'),
        createdAt: String(o.created_at || ''),
        itemsCount: Array.isArray(o.line_items) ? o.line_items.length : 0,
      }));

      res.json({
        configured: true,
        synced: true,
        storeOrigin: origin,
        totalOrders: Number(ordersCountJson.count ?? recentOrders.length),
        totalProducts: Number(productsCountJson.count ?? 0),
        pendingOrdersCount: recentOrders.filter(
          (o) => !o.status || o.status === 'pending' || o.status === 'unfulfilled'
        ).length,
        recentOrders,
        syncedAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(502).json({
        configured: true,
        synced: false,
        storeOrigin: origin,
        reason:
          error instanceof Error
            ? `Shopify sync failed: ${error.message}`
            : 'Unable to reach Shopify Admin API.',
      });
    }
  });

  // Reverse-proxy Firebase Auth helper routes (/__/auth/* and /__/firebase/*) so
  // first-party redirect auth works on custom domains without third-party cookie issues.
  app.use(['/__/auth', '/__/firebase'], async (req, res) => {
    if (!FIREBASE_AUTH_DOMAIN || !/^[a-z0-9.-]+$/i.test(FIREBASE_AUTH_DOMAIN)) {
      res.status(404).send('Firebase auth domain not configured.');
      return;
    }

    const targetUrl = new URL(req.originalUrl, `https://${FIREBASE_AUTH_DOMAIN}`);
    const forwardHeaders: Record<string, string> = {};
    for (const headerName of ['accept', 'accept-language', 'content-type', 'cookie', 'user-agent']) {
      const val = req.headers[headerName];
      if (typeof val === 'string' && val) {
        forwardHeaders[headerName] = val;
      }
    }
    forwardHeaders['x-forwarded-host'] = String(req.headers.host || '');

    try {
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const upstream = await fetch(targetUrl.toString(), {
        method: req.method,
        headers: forwardHeaders,
        body: hasBody && req.body ? JSON.stringify(req.body) : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });

      res.status(upstream.status);
      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (
          lower === 'content-encoding' ||
          lower === 'transfer-encoding' ||
          lower === 'content-length'
        ) {
          return;
        }
        res.setHeader(key, value);
      });
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    } catch {
      res.status(502).send('Unable to reach Firebase authentication handler.');
    }
  });

  app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    }
    next();
  });

  const httpServer = http.createServer(app);
  const distDir = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.RENDER === 'true' ||
    (process.env.npm_lifecycle_event === 'start' && hasBuiltDist);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run "npm run build" first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Deskline server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
