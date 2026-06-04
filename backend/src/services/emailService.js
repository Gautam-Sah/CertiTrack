let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}

const getTransporter = () => {
  if (!process.env.SMTP_HOST) return null;
  if (!nodemailer) return null;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false') === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  });
};

const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = getTransporter();
  if (!transporter) {
    console.log('[email]', { to, subject, text });
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
};

const buildEmailLayout = ({ title, preheader, body, footer = 'This is an automated CertiTrack email.' }) => `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="x-apple-disable-message-reformatting">
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader || title}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9;margin:0;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;box-shadow:0 18px 45px rgba(15,23,42,0.08);">
            <tr>
              <td style="background:#002147;padding:28px 32px;color:#ffffff;">
                <div style="font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#bfdbfe;font-weight:700;">CertiTrack</div>
                <div style="font-size:26px;line-height:1.25;font-weight:800;margin-top:8px;">${title}</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;">
                ${footer}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const buildOtpEmail = ({ title, intro, otp, expiryMinutes, actionLabel = 'verification' }) => {
  const text = `${intro}\n\n${otp}\n\nThis ${actionLabel} code expires in ${expiryMinutes} minutes. If you did not request this, ignore this email.`;
  const html = buildEmailLayout({
    title,
    preheader: `Your CertiTrack code is ${otp}`,
    body: `
      <p style="margin:0 0 18px;font-size:16px;line-height:1.6;color:#334155;">${intro}</p>
      <div style="margin:26px 0;padding:22px;border:1px solid #bfdbfe;background:#eff6ff;border-radius:14px;text-align:center;">
        <div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;color:#2563eb;font-weight:700;margin-bottom:10px;">Your code</div>
        <div style="font-size:36px;line-height:1;letter-spacing:0.28em;color:#002147;font-weight:800;font-family:Arial,Helvetica,sans-serif;">${otp}</div>
      </div>
      <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#475569;">This ${actionLabel} code expires in <strong style="color:#0f172a;">${expiryMinutes} minutes</strong>.</p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">If you did not request this code, you can safely ignore this email.</p>
    `,
  });

  return { text, html };
};

const buildTestEmail = ({ sentAt }) => {
  const text = `This is a CertiTrack SMTP test email sent at ${sentAt}.`;
  const html = buildEmailLayout({
    title: 'Email Delivery Test',
    preheader: 'CertiTrack SMTP is sending email successfully.',
    body: `
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#334155;">This message confirms that CertiTrack can send HTML email through your configured SMTP account.</p>
      <div style="padding:16px;border:1px solid #bbf7d0;background:#f0fdf4;border-radius:12px;color:#166534;font-size:14px;line-height:1.6;">
        SMTP delivery test completed at <strong>${sentAt}</strong>.
      </div>
    `,
  });

  return { text, html };
};

module.exports = { sendEmail, buildOtpEmail, buildTestEmail };
