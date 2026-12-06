import net from 'node:net';
import tls from 'node:tls';

export interface OtpMailPayload {
  to: string;
  otp: string;
  name: string;
}

export type MailSendResult =
  | { sent: true; provider: 'resend' | 'smtp' }
  | { sent: false; reason: string };

function buildOtpEmailHtml(name: string, otp: string): string {
  return `<div style="font-family:Georgia,serif;background:#FAF8F3;color:#1D1712;padding:32px;border:1px solid #DFD5C3;border-radius:16px;max-width:520px;margin:0 auto;">
    <p style="font-family:monospace;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#8C6B4A;margin:0 0 8px;">StudySquad · Global Interactive Engineering Campus</p>
    <h2 style="margin:0 0 12px;font-size:24px;font-weight:700;">StudySquad Campus Pass</h2>
    <p style="font-family:Inter,Arial,sans-serif;color:#463B30;font-size:14px;line-height:1.6;">Hello ${name.replace(/[<>&]/g, '')}, use this 6-digit verification code to open the Central Engineering Library &amp; Campus doors:</p>
    <div style="margin:22px 0;padding:16px 20px;background:#1A1510;color:#E8C56E;border-radius:12px;font-family:monospace;font-size:32px;font-weight:700;letter-spacing:10px;text-align:center;">${otp}</div>
    <p style="font-family:Inter,Arial,sans-serif;color:#786A5A;font-size:12px;">Expires in 5 minutes. Valid for verified worldwide scholars.</p>
  </div>`;
}

async function sendViaSmtp(params: {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  return new Promise((resolve) => {
    const useDirectTls = params.port === 465;
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const socket: net.Socket | tls.TLSSocket = useDirectTls
      ? tls.connect({ host: params.host, port: params.port, servername: params.host, timeout: 8000 })
      : net.connect({ host: params.host, port: params.port, timeout: 8000 });

    let activeSock: net.Socket | tls.TLSSocket = socket;
    let step = 0;
    let buffer = '';

    const writeCmd = (line: string) => {
      activeSock.write(`${line}\r\n`);
    };

    const attachHandlers = (sock: net.Socket | tls.TLSSocket) => {
      sock.on('error', () => finish(false));
      sock.on('timeout', () => {
        sock.destroy();
        finish(false);
      });
      sock.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const rawLine of lines) {
          if (!rawLine || /^\d{3}-/.test(rawLine)) continue;
          const code = Number(rawLine.slice(0, 3));
          if (Number.isNaN(code) || code >= 400) {
            sock.destroy();
            finish(false);
            return;
          }

          if (step === 0 && code === 220) {
            step = 1;
            writeCmd('EHLO studysquad.campus');
          } else if (step === 1 && code === 250) {
            if (!useDirectTls && params.port === 587) {
              step = 2;
              writeCmd('STARTTLS');
            } else {
              step = 4;
              writeCmd('AUTH LOGIN');
            }
          } else if (step === 2 && code === 220) {
            step = 3;
            const tlsSock = tls.connect({ socket: sock, servername: params.host, timeout: 8000 });
            activeSock = tlsSock;
            attachHandlers(tlsSock);
            writeCmd('EHLO studysquad.campus');
          } else if (step === 3 && code === 250) {
            step = 4;
            writeCmd('AUTH LOGIN');
          } else if (step === 4 && code === 334) {
            step = 5;
            writeCmd(Buffer.from(params.user).toString('base64'));
          } else if (step === 5 && code === 334) {
            step = 6;
            writeCmd(Buffer.from(params.pass).toString('base64'));
          } else if (step === 6 && code === 235) {
            step = 7;
            writeCmd(`MAIL FROM:<${params.from}>`);
          } else if (step === 7 && code === 250) {
            step = 8;
            writeCmd(`RCPT TO:<${params.to}>`);
          } else if (step === 8 && (code === 250 || code === 251)) {
            step = 9;
            writeCmd('DATA');
          } else if (step === 9 && code === 354) {
            step = 10;
            const body = [
              `From: StudySquad Campus <${params.from}>`,
              `To: <${params.to}>`,
              `Subject: ${params.subject}`,
              'MIME-Version: 1.0',
              'Content-Type: text/html; charset=UTF-8',
              '',
              params.html,
              '.',
            ].join('\r\n');
            writeCmd(body);
          } else if (step === 10 && code === 250) {
            step = 11;
            writeCmd('QUIT');
            sock.end();
            finish(true);
          }
        }
      });
    };

    attachHandlers(socket);
  });
}

export async function sendCampusOtpEmail(payload: OtpMailPayload): Promise<MailSendResult> {
  const html = buildOtpEmailHtml(payload.name, payload.otp);
  const subject = `${payload.otp} is your StudySquad Campus verification code`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const from = process.env.RESEND_FROM_EMAIL?.trim() || 'StudySquad <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject,
          html,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: 'resend' };
      }
      const errText = await res.text();
      return { sent: false, reason: `Resend API error (${res.status}): ${errText.slice(0, 120)}` };
    } catch (error) {
      return {
        sent: false,
        reason: error instanceof Error ? error.message : 'Resend network error',
      };
    }
  }

  const smtpHost = process.env.MAIL_SMTP_HOST?.trim();
  const smtpUser = process.env.MAIL_SMTP_USER?.trim();
  const smtpPass = process.env.MAIL_SMTP_PASS?.trim();
  const smtpPort = Number(process.env.MAIL_SMTP_PORT || '587');
  const smtpFrom = process.env.MAIL_FROM?.trim() || smtpUser || '';

  if (smtpHost && smtpUser && smtpPass && smtpFrom) {
    const ok = await sendViaSmtp({
      host: smtpHost,
      port: smtpPort,
      user: smtpUser,
      pass: smtpPass,
      from: smtpFrom,
      to: payload.to,
      subject,
      html,
    });
    return ok
      ? { sent: true, provider: 'smtp' }
      : { sent: false, reason: 'SMTP delivery failed. Check MAIL_SMTP_* settings.' };
  }

  return { sent: false, reason: 'NO_MAIL_PROVIDER' };
}
