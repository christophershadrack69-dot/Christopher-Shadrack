# Deskline — Render Deployment Guide

Deskline is a full-stack React + Vite + Express application (`server.ts`) backed by Firebase Authentication and Cloud Firestore.

## 1. Render Web Service Settings

Create a new **Web Service** on Render connected to your repository with these exact settings:

| Setting | Value |
| :--- | :--- |
| **Language / Runtime** | `Node` (Node `22.18.0` or newer, set via `package.json` `engines.node`) |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

> **Note:** `npm run build` runs `vite build` to output the static frontend into `dist/`, and `npm start` runs `node server.ts` in production mode, binding to `process.env.PORT` on `0.0.0.0`, serving `dist/` and all `/api/*` routes.  
> If you set `NODE_ENV=production` in Render's Environment Variables manually, change the Build Command to `npm install --include=dev && npm run build` so TypeScript/build tooling installs during build (or omit `NODE_ENV` so Render only sets `NODE_ENV=production` at runtime).

---

## 2. Environment Variables

Configure these in **Render Dashboard -> Your Service -> Environment**:

### Server / Runtime
- `PORT` — Automatically provided by Render (falls back to `3000` locally).
- `NODE_ENV` — Automatically set to `production` by Render during `npm start` so `server.ts` serves `dist/` instead of the Vite dev server.
- `NODE_VERSION` *(optional)* — Set to `22` if your Render workspace defaults below Node `22.18.0`.
- `FIREBASE_PROJECT_ID` *(optional)* — Overrides the `projectId` read from `firebase-applet-config.json` for server-side Firebase ID token verification.

### SMTP Email Notifications (Optional)
Used by `/api/notifications/send-email` and `/api/notifications/config-status`. If omitted, updates still appear in the Shared Client Portal.
- `SMTP_HOST` — SMTP server hostname (e.g., `smtp.gmail.com`, `smtp.resend.com`).
- `SMTP_PORT` — SMTP port (`587` for STARTTLS, `465` for SSL/TLS). Defaults to `587`.
- `SMTP_SECURE` — Set to `true` for port `465` TLS or `false` for STARTTLS (`587`).
- `SMTP_USER` — SMTP login username / email address.
- `SMTP_PASS` — SMTP password or app-specific password.
- `SMTP_FROM` — Optional sender header (e.g., `Deskline Operations <notifications@yourdomain.com>`). Defaults to `SMTP_USER`.

### WooCommerce Sync (Optional)
Used by `/api/ecommerce/config-status` and `/api/ecommerce/woocommerce/overview`.
- `WOO_STORE_URL` — Default public HTTPS WooCommerce store origin (e.g., `https://store.example.com`).
- `WOO_CONSUMER_KEY` — WooCommerce REST API Consumer Key (`ck_...`).
- `WOO_CONSUMER_SECRET` — WooCommerce REST API Consumer Secret (`cs_...`).

### Shopify Sync (Optional)
Used by `/api/ecommerce/config-status` and `/api/ecommerce/shopify/overview`.
- `SHOPIFY_STORE_DOMAIN` — Default public Shopify domain (e.g., `mybrand.myshopify.com`).
- `SHOPIFY_ADMIN_ACCESS_TOKEN` — Shopify Admin API access token (`shpat_...`) with order & product read scopes.

---

## 3. Authorize Your Render / Custom Domain in Firebase Authentication

`firebase-applet-config.json` has no hardcoded app URLs, and portal/invite links are generated dynamically from `window.location.origin`. Once deployed, authorize every domain where users open Deskline:

1. Open the [Firebase Console](https://console.firebase.google.com/) and select project **`gen-lang-client-0296774118`**.
2. Go to **Authentication -> Settings -> Authorized domains**.
3. Click **Add domain** and add every hostname you use (without `https://`):
   - Your Render hostname (e.g., `deskline.onrender.com`)
   - Your custom domain apex and/or subdomain (e.g., `app.yourdomain.com`, `yourdomain.com`, `www.yourdomain.com`)
4. *(Optional, for first-party redirect auth in strict mobile/PWA browsers)*: `server.ts` automatically proxies `/__/auth/*` and `/__/firebase/*` to `gen-lang-client-0296774118.firebaseapp.com`. If you want redirect sign-in to stay on your custom domain, set `VITE_FIREBASE_AUTH_DOMAIN=app.yourdomain.com` before building **and** add `https://app.yourdomain.com/__/auth/handler` under **Authorized redirect URIs** in your Google Cloud Console OAuth 2.0 Web Client.
5. *(Only if your Google Cloud API key has HTTP referrer restrictions)*: In **Google Cloud Console -> APIs & Services -> Credentials**, ensure your browser API key allows your custom domain referrer (`https://app.yourdomain.com/*`).
