// src/lib/mailer.ts
import nodemailer from 'nodemailer';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { emailNotifications } from '../db/schema.ts';

export type RegistrationNotificationType =
  | 'membership'
  | 'athlete'
  | 'event'
  | 'volunteer'
  | 'sponsor'
  | 'mentor'
  | 'mentorship_request'
  | 'idea'
  | 'enquiry'
  | 'donation'
  | 'newsletter'
  | 'system';

export type NotificationTriggerEvent =
  | 'completed'
  | 'incomplete_reminder'
  | 'status_update'
  | 'event_reminder'
  | 'test';

export interface NotificationEmailParams {
  recipientEmail: string;
  recipientName?: string;
  registrationType: RegistrationNotificationType;
  triggerEvent: NotificationTriggerEvent;
  referenceCode?: string;
  subject: string;
  headline: string;
  introText: string;
  details?: Array<{ label: string; value: string }>;
  ctaLabel?: string;
  ctaPath?: string;
  footerNote?: string;
  brandVariant?: 'kpyf' | 'marathon';
}

export interface DispatchResult {
  id: number | null;
  delivered: boolean;
  deliveryStatus: 'sent' | 'queued' | 'failed';
  deliveryMode: 'smtp' | 'webhook' | 'not_configured';
  errorMessage: string;
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHttpUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function isBlockedWebhookHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '169.254.169.254' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

export function getMailProviderStatus() {
  const hasSmtp = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
  const hasWebhook = Boolean(process.env.EMAIL_WEBHOOK_URL);
  return {
    smtpConfigured: hasSmtp,
    webhookConfigured: hasWebhook,
    activeMode: hasSmtp ? 'smtp' : hasWebhook ? 'webhook' : 'not_configured',
    fromAddress:
      process.env.SMTP_FROM ||
      process.env.SMTP_USER ||
      'kwaraprogressiveyouthforum@gmail.com',
  };
}

function buildEmailContent(params: NotificationEmailParams): {
  bodyText: string;
  bodyHtml: string;
} {
  const baseUrl = sanitizeHttpUrl(process.env.APP_URL || '');
  const ctaUrl = baseUrl
    ? params.ctaPath
      ? `${baseUrl.replace(/\/$/, '')}${params.ctaPath.startsWith('/') ? '' : '/'}${params.ctaPath}`
      : baseUrl
    : '';

  const isMarathon = params.brandVariant === 'marathon';
  const headerBg = isMarathon ? '#091722' : '#0B6E4F';
  const accentColor = '#E5A928';
  const brandTitle = isMarathon
    ? 'Harmony Marathon 2027 — Kwara State @ 60'
    : 'Kwara Progressive Youth Forum (KPYF)';
  const greetingName = params.recipientName?.trim() || 'Participant';

  const details = params.details || [];
  const textLines = [
    brandTitle,
    '------------------------------------------------------------',
    '',
    `Dear ${greetingName},`,
    '',
    params.headline,
    '',
    params.introText,
    '',
  ];

  if (details.length > 0) {
    textLines.push('Summary:');
    for (const item of details) {
      textLines.push(`- ${item.label}: ${item.value}`);
    }
    textLines.push('');
  }

  if (ctaUrl && params.ctaLabel) {
    textLines.push(`${params.ctaLabel}: ${ctaUrl}`);
    textLines.push('');
  }

  textLines.push(
    params.footerNote ||
      'Head Office: No. 4 Hajj Camp Area, Adewole, Ilorin, Kwara State, Nigeria.'
  );
  textLines.push('Contact: kwaraprogressiveyouthforum@gmail.com');

  const safeDetailsHtml =
    details.length > 0
      ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0;background:#F8F9F7;border:1px solid #E2E7E3;border-radius:8px;">
          ${details
            .map(
              (d) => `<tr>
                <td style="padding:10px 14px;border-bottom:1px solid #E2E7E3;font-size:13px;color:#5A6B62;width:42%;">${escapeHtml(d.label)}</td>
                <td style="padding:10px 14px;border-bottom:1px solid #E2E7E3;font-size:13px;color:#0F1F2E;font-weight:600;">${escapeHtml(d.value)}</td>
              </tr>`
            )
            .join('')}
        </table>`
      : '';

  const safeCtaHtml =
    ctaUrl && params.ctaLabel
      ? `<p style="margin:24px 0 12px;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 22px;background:${headerBg};color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">
            ${escapeHtml(params.ctaLabel)}
          </a>
        </p>`
      : '';

  const bodyHtml = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px;background:#F4F6F4;font-family:Arial,Helvetica,sans-serif;color:#1F2D27;">
  <table role="presentation" style="max-width:600px;margin:0 auto;width:100%;border-collapse:collapse;background:#FFFFFF;border:1px solid #E2E7E3;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:${headerBg};padding:22px 28px;border-bottom:3px solid ${accentColor};">
        <p style="margin:0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:${accentColor};font-weight:bold;">
          Official Notification
        </p>
        <h1 style="margin:6px 0 0;font-size:20px;color:#FFFFFF;font-weight:700;">
          ${escapeHtml(brandTitle)}
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:14px;line-height:1.6;color:#2E3B34;">
        <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(greetingName)}</strong>,</p>
        <h2 style="margin:0 0 12px;font-size:18px;color:#0F1F2E;">${escapeHtml(params.headline)}</h2>
        <p style="margin:0 0 16px;">${escapeHtml(params.introText)}</p>
        ${safeDetailsHtml}
        ${safeCtaHtml}
        <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E2E7E3;font-size:12px;color:#5A6B62;">
          ${escapeHtml(
            params.footerNote ||
              'Head Office: No. 4 Hajj Camp Area, Adewole, Ilorin, Kwara State, Nigeria.'
          )}<br />
          Email: kwaraprogressiveyouthforum@gmail.com
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { bodyText: textLines.join('\n'), bodyHtml };
}

async function deliverRawEmail(payload: {
  recipientEmail: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  registrationType: string;
  triggerEvent: string;
  referenceCode: string;
}): Promise<Omit<DispatchResult, 'id'>> {
  const status = getMailProviderStatus();

  if (status.smtpConfigured) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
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
      await transporter.sendMail({
        from: status.fromAddress,
        to: payload.recipientEmail,
        subject: payload.subject,
        text: payload.bodyText,
        html: payload.bodyHtml,
      });
      return {
        delivered: true,
        deliveryStatus: 'sent',
        deliveryMode: 'smtp',
        errorMessage: '',
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP delivery failed.';
      return {
        delivered: false,
        deliveryStatus: 'failed',
        deliveryMode: 'smtp',
        errorMessage: msg.slice(0, 300),
      };
    }
  }

  if (status.webhookConfigured) {
    try {
      const parsed = new URL(process.env.EMAIL_WEBHOOK_URL!);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return {
          delivered: false,
          deliveryStatus: 'failed',
          deliveryMode: 'webhook',
          errorMessage: 'Webhook URL must use http or https scheme.',
        };
      }
      if (isBlockedWebhookHost(parsed.hostname)) {
        return {
          delivered: false,
          deliveryStatus: 'failed',
          deliveryMode: 'webhook',
          errorMessage: 'Webhook destination host is not allowed.',
        };
      }
      const resp = await fetch(parsed.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: payload.recipientEmail,
          recipientEmail: payload.recipientEmail,
          from: status.fromAddress,
          subject: payload.subject,
          text: payload.bodyText,
          html: payload.bodyHtml,
          registrationType: payload.registrationType,
          triggerEvent: payload.triggerEvent,
          referenceCode: payload.referenceCode,
        }),
      });
      if (resp.ok) {
        return {
          delivered: true,
          deliveryStatus: 'sent',
          deliveryMode: 'webhook',
          errorMessage: '',
        };
      }
      return {
        delivered: false,
        deliveryStatus: 'failed',
        deliveryMode: 'webhook',
        errorMessage: `Webhook returned HTTP ${resp.status}`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Webhook request failed.';
      return {
        delivered: false,
        deliveryStatus: 'failed',
        deliveryMode: 'webhook',
        errorMessage: msg.slice(0, 300),
      };
    }
  }

  return {
    delivered: false,
    deliveryStatus: 'queued',
    deliveryMode: 'not_configured',
    errorMessage:
      'Notification saved in queue. Configure SMTP_HOST/SMTP_USER/SMTP_PASS or EMAIL_WEBHOOK_URL to deliver directly to inboxes.',
  };
}

export async function sendAndRecordEmail(
  params: NotificationEmailParams
): Promise<DispatchResult> {
  const emailLower = params.recipientEmail.trim().toLowerCase();
  const { bodyText, bodyHtml } = buildEmailContent(params);
  const referenceCode = (params.referenceCode || '').slice(0, 80);

  const delivery = await deliverRawEmail({
    recipientEmail: emailLower,
    subject: params.subject,
    bodyText,
    bodyHtml,
    registrationType: params.registrationType,
    triggerEvent: params.triggerEvent,
    referenceCode,
  });

  try {
    const inserted = await db
      .insert(emailNotifications)
      .values({
        recipientEmail: emailLower,
        recipientName: (params.recipientName || '').slice(0, 120),
        registrationType: params.registrationType,
        triggerEvent: params.triggerEvent,
        referenceCode,
        subject: params.subject.slice(0, 220),
        bodyText,
        bodyHtml,
        deliveryStatus: delivery.deliveryStatus,
        deliveryMode: delivery.deliveryMode,
        errorMessage: delivery.errorMessage,
        sentAt: delivery.delivered ? new Date() : null,
      })
      .returning({ id: emailNotifications.id });

    return {
      id: inserted[0]?.id ?? null,
      ...delivery,
    };
  } catch (err) {
    console.error('Failed recording email notification:', err);
    return {
      id: null,
      ...delivery,
    };
  }
}

export async function retrySavedEmailNotification(
  notificationId: number
): Promise<DispatchResult | null> {
  const rows = await db
    .select()
    .from(emailNotifications)
    .where(eq(emailNotifications.id, notificationId))
    .limit(1);
  if (rows.length === 0) return null;
  const row = rows[0];

  const delivery = await deliverRawEmail({
    recipientEmail: row.recipientEmail,
    subject: row.subject,
    bodyText: row.bodyText,
    bodyHtml: row.bodyHtml,
    registrationType: row.registrationType,
    triggerEvent: row.triggerEvent,
    referenceCode: row.referenceCode,
  });

  await db
    .update(emailNotifications)
    .set({
      deliveryStatus: delivery.deliveryStatus,
      deliveryMode: delivery.deliveryMode,
      errorMessage: delivery.errorMessage,
      sentAt: delivery.delivered ? new Date() : row.sentAt,
    })
    .where(eq(emailNotifications.id, notificationId));

  return { id: notificationId, ...delivery };
}
