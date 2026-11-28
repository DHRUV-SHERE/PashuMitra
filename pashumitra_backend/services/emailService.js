const axios = require('axios');
const nodemailer = require('nodemailer');

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 15000;

const escapeHtml = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const stripHtml = (html) => String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

// ---- Brevo (HTTPS API) -- used whenever BREVO_API_KEY is set ----
const sendViaBrevo = async ({ to, subject, html, text, replyTo }) => {
  const senderEmail = (process.env.BREVO_SENDER_EMAIL || '').trim();
  if (!senderEmail) throw new Error('BREVO_SENDER_EMAIL is not set');
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean).map((e) => ({ email: String(e).trim() }));
  const payload = {
    sender: { name: process.env.BREVO_SENDER_NAME || 'PashuMitra', email: senderEmail },
    to: recipients,
    subject,
    htmlContent: html,
    textContent: text || stripHtml(html),
  };
  if (replyTo) payload.replyTo = typeof replyTo === 'string' ? { email: replyTo } : replyTo;

  const res = await axios.post(BREVO_URL, payload, {
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    timeout: TIMEOUT_MS,
  });
  return res.data && res.data.messageId;
};

// ---- Nodemailer SMTP fallback (local dev) -- EMAIL_USER / EMAIL_PASS ----
let smtpTransporter = null;
const getSmtp = () => {
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      connectionTimeout: TIMEOUT_MS,
      socketTimeout: TIMEOUT_MS,
    });
  }
  return smtpTransporter;
};

const sendViaSmtp = async ({ to, subject, html, text, replyTo }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('No email transport configured (set BREVO_API_KEY or EMAIL_USER/EMAIL_PASS)');
  }
  const info = await getSmtp().sendMail({
    from: `"${process.env.BREVO_SENDER_NAME || 'PashuMitra'}" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
    text: text || stripHtml(html),
    ...(replyTo ? { replyTo } : {}),
  });
  return info.messageId;
};

/**
 * Core sender. Resolves true on success, throws on failure (callers decide how to react).
 * Transport: Brevo HTTPS API if BREVO_API_KEY is set, otherwise SMTP (EMAIL_USER/EMAIL_PASS).
 */
const sendEmail = async ({ to, subject, html, text, replyTo }) => {
  const useBrevo = Boolean(process.env.BREVO_API_KEY);
  const transport = useBrevo ? 'brevo' : 'smtp';
  try {
    const id = useBrevo
      ? await sendViaBrevo({ to, subject, html, text, replyTo })
      : await sendViaSmtp({ to, subject, html, text, replyTo });
    console.log(`Email sent via ${transport}${id ? ` (id ${id})` : ''}`);
    return true;
  } catch (error) {
    const detail = error.response
      ? `HTTP ${error.response.status} ${JSON.stringify(error.response.data)}`
      : error.message;
    console.error(`Email send failed via ${transport}: ${detail}`);
    throw error;
  }
};

// Password reset code email. Returns true/false (never throws), as the controller expects.
const sendVerificationCode = async (email, code) => {
  try {
    await sendEmail({
      to: email,
      subject: 'Password Reset Verification Code - PashuMitra',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">PashuMitra Password Reset</h2>
          <p>You have requested to reset your password. Use the verification code below:</p>
          <div style="background-color: #f3f4f6; padding: 15px; text-align: center; margin: 20px 0;">
            <h1 style="color: #2563eb; margin: 0; font-size: 32px; letter-spacing: 5px;">${escapeHtml(code)}</h1>
          </div>
          <p>This code will expire in 10 minutes.</p>
          <p>If you didn't request this reset, please ignore this email.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #6b7280; font-size: 12px;">PashuMitra - Animal Healthcare Platform</p>
        </div>
      `,
      text: `Your PashuMitra password reset code is ${code}. It expires in 10 minutes. If you didn't request this, ignore this email.`,
    });
    return true;
  } catch (error) {
    return false;
  }
};

// Contact form notification to the admin. Throws on failure (route returns 500, as before).
const sendContactEmail = async ({ name, email, phone, subject, message }) => {
  const row = (label, value) => `
            <tr>
              <td style="padding:10px; border:1px solid #ddd; font-weight:bold;">${label}</td>
              <td style="padding:10px; border:1px solid #ddd;">${escapeHtml(value)}</td>
            </tr>`;
  return sendEmail({
    to: process.env.ADMIN_EMAIL,
    replyTo: email,
    subject: `New Contact Form Submission from ${String(name).replace(/[\r\n]+/g, ' ')}`,
    html: `
        <div style="font-family:Arial, sans-serif; padding:20px; border-radius:10px; background:#f4f7fb; color:#333;">
          <h2 style="color:#2c3e50;">New Contact Form Submission</h2>
          <p style="font-size:16px;">You've received a new message from your website:</p>
          <table style="width:100%; border-collapse:collapse; margin:20px 0;">${row('Subject', subject)}${row('Name', name)}${row('Email', email)}${row('Phone', phone || 'Not Provided')}${row('Message', message)}
          </table>
          <p style="font-size:14px; color:#555;">This is an automated mail from your Contact Form.</p>
        </div>
      `,
    text: `Subject: ${subject}\nName: ${name}\nEmail: ${email}\nPhone: ${phone || 'Not Provided'}\n\n${message}`,
  });
};

// Log which transport will be used (never logs secrets)
console.log(
  process.env.BREVO_API_KEY
    ? 'Email transport: Brevo HTTPS API'
    : process.env.EMAIL_USER && process.env.EMAIL_PASS
      ? 'Email transport: SMTP fallback (EMAIL_USER/EMAIL_PASS)'
      : 'Email transport: NOT CONFIGURED (set BREVO_API_KEY)'
);

module.exports = { sendEmail, sendVerificationCode, sendContactEmail, escapeHtml };
