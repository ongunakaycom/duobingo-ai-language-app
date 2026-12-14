// Gmail API sender for transactional email. OAuth access tokens are refreshed
// lazily and cached only in the current serverless process.
const crypto = require('crypto');

let cachedAccessToken = null;
let cachedAccessTokenExpiresAt = 0;

function getGmailConfig(env = process.env) {
  const config = {
    clientId: env.GMAIL_CLIENT_ID,
    clientSecret: env.GMAIL_CLIENT_SECRET,
    refreshToken: env.GMAIL_REFRESH_TOKEN,
    sender: env.GMAIL_SENDER,
    fromName: env.GMAIL_FROM_NAME || 'Duobingo',
  };

  const missing = Object.entries(config)
    .filter(([key, value]) => key !== 'fromName' && !value)
    .map(([key]) => key);

  if (missing.length) {
    const envNames = {
      clientId: 'GMAIL_CLIENT_ID',
      clientSecret: 'GMAIL_CLIENT_SECRET',
      refreshToken: 'GMAIL_REFRESH_TOKEN',
      sender: 'GMAIL_SENDER',
    };
    throw new Error(`Missing Gmail API configuration: ${missing.map((key) => envNames[key]).join(', ')}`);
  }

  if (!/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(config.sender)) {
    throw new Error('GMAIL_SENDER must be a valid email address');
  }

  return config;
}

async function getAccessToken(config, fetchImpl = fetch, now = Date.now()) {
  if (cachedAccessToken && cachedAccessTokenExpiresAt > now + 30_000) {
    return cachedAccessToken;
  }

  const response = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: config.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || !payload.access_token) {
    const reason = payload.error_description || payload.error || `HTTP ${response.status}`;
    throw new Error(`Gmail OAuth token request failed: ${reason}`);
  }

  cachedAccessToken = payload.access_token;
  cachedAccessTokenExpiresAt = now + (Number(payload.expires_in) || 3600) * 1000;
  return cachedAccessToken;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function encodeHeader(value) {
  const safeValue = String(value).replace(/[\r\n]/g, ' ').trim();
  return `=?UTF-8?B?${Buffer.from(safeValue, 'utf8').toString('base64')}?=`;
}

function wrapBase64(value) {
  return value.match(/.{1,76}/g)?.join('\r\n') || '';
}

function buildVerificationEmail({ to, verifyUrl, expiresAt, appName = 'Duobingo' }) {
  const recipient = String(to || '').trim();
  if (!/^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[^\s<>@\r\n]+$/.test(recipient)) {
    throw new Error('A valid recipient email address is required');
  }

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
          <p style="margin:0 0 24px;"><a href="${safeUrl}" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#58cc02;color:#ffffff;font-weight:700;text-decoration:none;">Verify email</a></p>
          <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#777;">Or paste this link into your browser:</p>
          <p style="margin:0 0 24px;font-size:14px;line-height:1.6;word-break:break-all;color:#1cb0f6;">${safeUrl}</p>
          <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#777;">This link expires on ${escapeHtml(expiryText)}.</p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:#777;">If you didn't create this account, you can safely ignore this email.</p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    to: recipient,
  };
}

function buildRawMessage(message, config) {
  const boundary = `duobingo_${crypto.randomBytes(18).toString('hex')}`;
  const fromName = encodeHeader(config.fromName);
  const text = wrapBase64(Buffer.from(message.text, 'utf8').toString('base64'));
  const html = wrapBase64(Buffer.from(message.html, 'utf8').toString('base64'));
  const mimeMessage = [
    `From: ${fromName} <${config.sender}>`,
    `To: ${message.to}`,
    `Subject: ${encodeHeader(message.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    text,
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    html,
    `--${boundary}--`,
  ].join('\r\n');

  return Buffer.from(mimeMessage, 'utf8').toString('base64url');
}

async function sendVerificationEmail({ to, verifyUrl, expiresAt, appName }) {
  const config = getGmailConfig();
  const message = buildVerificationEmail({ to, verifyUrl, expiresAt, appName });
  const accessToken = await getAccessToken(config);
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: buildRawMessage(message, config) }),
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const reason = payload.error?.message || `HTTP ${response.status}`;
    throw new Error(`Gmail API send failed: ${reason}`);
  }

  return payload;
}

function buildAdminNotificationEmail({
  to,
  email,
  username,
  provider,
  isVerified,
  createdAt,
  appName = 'Duobingo',
}) {
  const recipient = String(to || '').trim();
  if (!/^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[^\s<>@\r\n]+$/.test(recipient)) {
    throw new Error('A valid recipient email address is required');
  }

  const safeName = escapeHtml(appName);
  const safeEmail = escapeHtml(email);
  const safeUsername = escapeHtml(username || '—');
  const safeProvider = escapeHtml(provider);
  const verifiedText = isVerified ? 'verified immediately' : 'pending email verification';
  const createdText = createdAt ? new Date(createdAt).toUTCString() : 'just now';

  return {
    subject: `New Duobingo signup: ${safeEmail}`,
    text: [
      `A new account signed up on ${appName}.`,
      '',
      `Email: ${safeEmail}`,
      `Username: ${safeUsername}`,
      `Provider: ${safeProvider}`,
      `Status: ${verifiedText}`,
      `Created: ${createdText}`,
      '',
      '— Duobingo system',
    ].join('\n'),
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f7f7f7;font-family:Arial,Helvetica,sans-serif;color:#3c3c3c;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;">
      <tr>
        <td>
          <h1 style="margin:0 0 16px;font-size:24px;color:#58cc02;">${safeName}</h1>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">A new account signed up on ${safeName}.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#777;font-size:14px;"><strong>Email:</strong></td><td style="padding:6px 0;font-size:14px;">${safeEmail}</td></tr>
            <tr><td style="padding:6px 0;color:#777;font-size:14px;"><strong>Username:</strong></td><td style="padding:6px 0;font-size:14px;">${safeUsername}</td></tr>
            <tr><td style="padding:6px 0;color:#777;font-size:14px;"><strong>Provider:</strong></td><td style="padding:6px 0;font-size:14px;">${safeProvider}</td></tr>
            <tr><td style="padding:6px 0;color:#777;font-size:14px;"><strong>Status:</strong></td><td style="padding:6px 0;font-size:14px;">${verifiedText}</td></tr>
            <tr><td style="padding:6px 0;color:#777;font-size:14px;"><strong>Created:</strong></td><td style="padding:6px 0;font-size:14px;">${createdText}</td></tr>
          </table>
          <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#777;">— Duobingo system</p>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    to: recipient,
  };
}

async function sendNewUserAdminNotification({
  email,
  username,
  provider,
  isVerified,
  createdAt,
  to = process.env.ADMIN_NOTIFY_EMAIL || 'info@ongunakay.com',
  sendEmail = sendVerificationEmail,
}) {
  if (!to) {
    console.error('[auth] ADMIN_NOTIFY_EMAIL not configured; skipping admin notification');
    return;
  }

  const config = getGmailConfig();
  const message = buildAdminNotificationEmail({
    to,
    email,
    username,
    provider,
    isVerified,
    createdAt,
  });
  const accessToken = await getAccessToken(config);
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: buildRawMessage(message, config) }),
  });
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const reason = payload.error?.message || `HTTP ${response.status}`;
    throw new Error(`Gmail API admin notification failed: ${reason}`);
  }

  return payload;
}

module.exports = {
  buildVerificationEmail,
  getGmailConfig,
  sendVerificationEmail,
  buildAdminNotificationEmail,
  sendNewUserAdminNotification,
};
