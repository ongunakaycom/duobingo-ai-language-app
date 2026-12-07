// services/email/mailer.js
//
// Google Workspace SMTP transport for transactional email. The transport is
// created lazily so importing this module (for example from unit tests) does
// not open sockets.
const nodemailer = require('nodemailer');

let cachedTransport = null;

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase() === 'true';
}

function getSmtpConfig(env = process.env) {
  const host = env.SMTP_HOST;
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;
  const from = env.SMTP_FROM || user;

  if (!host) throw new Error('SMTP_HOST missing');
  if (!user) throw new Error('SMTP_USER missing');
  if (!pass) throw new Error('SMTP_PASS missing');
  if (!from) throw new Error('SMTP_FROM missing');

  return {
    host,
    port: Number(env.SMTP_PORT) || 587,
    secure: parseBoolean(env.SMTP_SECURE, false),
    auth: { user, pass },
    from,
  };
}

function getTransport() {
  if (!cachedTransport) {
    const { host, port, secure, auth } = getSmtpConfig();
    cachedTransport = nodemailer.createTransport({
      host,
      port,
      secure,
      auth,
    });
  }
  return cachedTransport;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildVerificationEmail({ to, verifyUrl, expiresAt, appName = 'Duobingo' }) {
  const safeName = escapeHtml(appName);
  const safeUrl = escapeHtml(verifyUrl);
  const expiryText = expiresAt ? new Date(expiresAt).toUTCString() : '24 hours';

  return {
    subject: `Verify your ${appName} email`,
    text: [
      `Welcome to ${appName}!`,
      '',
      'Please confirm your email address to activate your account:',
      verifyUrl,
      '',
      `This link expires on ${expiryText}.`,
      "If you didn't create this account, you can safely ignore this email.",
    ].join('\n'),
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#3c3c3c;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;">
      <tr>
        <td>
          <h1 style="margin:0 0 16px;font-size:24px;color:#58cc02;">${safeName}</h1>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Welcome! Please confirm your email address to activate your account.</p>
          <p style="margin:0 0 24px;">
            <a href="${safeUrl}" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#58cc02;color:#ffffff;font-weight:700;text-decoration:none;">Verify email</a>
          </p>
          <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#777;">Or paste this link into your browser:</p>
          <p style="margin:0 0 24px;font-size:14px;line-height:1.6;word-break:break-all;color:#1cb0f6;">${safeUrl}</p>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#777;">This link expires on ${escapeHtml(expiryText)}.</p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#777;">If you didn't create this account, you can safely ignore this email.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    to,
  };
}

async function sendVerificationEmail({ to, verifyUrl, expiresAt, appName }) {
  const { from } = getSmtpConfig();
  const message = buildVerificationEmail({ to, verifyUrl, expiresAt, appName });

  const info = await getTransport().sendMail({
    from,
    to: message.to,
    subject: message.subject,
    text: message.text,
    html: message.html,
  });

  return info;
}

module.exports = {
  buildVerificationEmail,
  getSmtpConfig,
  sendVerificationEmail,
};
