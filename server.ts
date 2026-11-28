import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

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

async function startServer() {
  const app = express();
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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Deskline server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
