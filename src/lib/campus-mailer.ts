import nodemailer from 'nodemailer';

export interface OtpMailPayload {
  to: string;
  otp: string;
  name: string;
}

export type MailSendResult =
  | { sent: true; provider: 'resend' | 'gmail' }
  | { sent: false; reason: string };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[char] ?? char;
  });
}

function buildOtpEmailHtml(name: string, otp: string): string {
  return `<div style="font-family:Georgia,serif;background:#FAF8F3;color:#1D1712;padding:32px;border:1px solid #DFD5C3;border-radius:16px;max-width:520px;margin:0 auto;">
    <p style="font-family:monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8C6B4A;margin:0 0 8px;">StudySquad</p>
    <h2 style="margin:0 0 12px;font-size:24px;font-weight:700;">Your Access Code</h2>
    <p style="font-family:Arial,sans-serif;color:#463B30;font-size:14px;line-height:1.6;">Hello ${escapeHtml(name)}, enter this 6-digit code to continue to The Library:</p>
    <div style="margin:22px 0;padding:16px 20px;background:#1A1510;color:#E8C56E;border-radius:12px;font-family:monospace;font-size:32px;font-weight:700;letter-spacing:10px;text-align:center;">${otp}</div>
    <p style="font-family:Arial,sans-serif;color:#786A5A;font-size:12px;">This code expires in 5 minutes. If you did not request it, you can ignore this email.</p>
  </div>`;
}

function buildOtpEmailText(name: string, otp: string): string {
  return `Hello ${name},\n\nYour StudySquad access code is ${otp}. It expires in 5 minutes. If you did not request it, you can ignore this email.\n\nStudySquad · The Library`;
}

function getErrorDetails(error: unknown): { message: string; responseCode?: number } {
  if (!error || typeof error !== 'object') {
    return { message: 'Unknown mail delivery error.' };
  }
  const candidate = error as { message?: unknown; responseCode?: unknown; code?: unknown };
  return {
    message:
      typeof candidate.message === 'string'
        ? candidate.message
        : typeof candidate.code === 'string'
          ? candidate.code
          : 'Unknown mail delivery error.',
    responseCode:
      typeof candidate.responseCode === 'number' ? candidate.responseCode : undefined,
  };
}

function getGmailCredentials(): { user: string; password: string } | null {
  const user = process.env.GMAIL_USER?.trim() ?? '';
  const password = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '') ?? '';
  return user && password ? { user, password } : null;
}

export function hasCampusMailCredentials(): boolean {
  return Boolean(
    getGmailCredentials() ||
      process.env.RESEND_API_KEY?.trim() ||
      process.env.GMAIL_USER?.trim() ||
      process.env.GMAIL_APP_PASSWORD?.trim()
  );
}

async function sendViaGmail(
  payload: OtpMailPayload,
  user: string,
  password: string,
  html: string,
  subject: string,
  text: string
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass: password },
  });
  try {
    await transporter.sendMail({
      from: `"StudySquad" <${user}>`,
      to: payload.to,
      subject,
      html,
      text,
    });
  } finally {
    transporter.close();
  }
}

async function sendViaResend(
  payload: OtpMailPayload,
  apiKey: string,
  html: string,
  subject: string,
  text: string
): Promise<void> {
  const from = process.env.RESEND_FROM_EMAIL?.trim() || 'StudySquad <onboarding@resend.dev>';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [payload.to], subject, html, text }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 120);
    throw new Error(`Resend delivery failed (${response.status}): ${detail}`);
  }
}

export async function sendCampusOtpEmail(payload: OtpMailPayload): Promise<MailSendResult> {
  const html = buildOtpEmailHtml(payload.name, payload.otp);
  const text = buildOtpEmailText(payload.name, payload.otp);
  const subject = `Your StudySquad access code: ${payload.otp}`;
  const gmail = getGmailCredentials();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const failures: string[] = [];

  if (gmail) {
    try {
      await sendViaGmail(payload, gmail.user, gmail.password, html, subject, text);
      return { sent: true, provider: 'gmail' };
    } catch (error) {
      const details = getErrorDetails(error);
      failures.push(
        details.responseCode === 535 || /\b535\b/.test(details.message)
          ? 'Gmail SMTP authentication failed (535). Check GMAIL_USER and regenerate GMAIL_APP_PASSWORD in Google Account security settings.'
          : `Gmail delivery failed: ${details.message}`
      );
    }
  } else if (process.env.GMAIL_USER?.trim() || process.env.GMAIL_APP_PASSWORD?.trim()) {
    failures.push('GMAIL_USER and GMAIL_APP_PASSWORD must both be configured.');
  }

  if (resendKey) {
    try {
      await sendViaResend(payload, resendKey, html, subject, text);
      return { sent: true, provider: 'resend' };
    } catch (error) {
      failures.push(
        error instanceof Error ? error.message : 'Resend delivery failed.'
      );
    }
  }

  if (failures.length > 0) {
    return { sent: false, reason: failures.join(' ') };
  }
  return { sent: false, reason: 'NO_MAIL_PROVIDER' };
}
