require('dotenv').config();

const { sendEmail, buildTestEmail } = require('../services/emailService');

const recipient = process.argv[2] || '25ug1bycs0900@bmsit.in';

const requiredEnv = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
const missing = requiredEnv.filter((key) => !process.env[key]);

const run = async () => {
  if (missing.length) {
    throw new Error(`Missing SMTP environment values: ${missing.join(', ')}`);
  }

  try {
    require.resolve('nodemailer');
  } catch {
    throw new Error('nodemailer is not installed. Run `npm install` in the backend folder.');
  }

  const sentAt = new Date().toISOString();
  const email = buildTestEmail({ sentAt });

  await sendEmail({
    to: recipient,
    subject: 'CertiTrack email delivery test',
    ...email,
  });

  console.log(`Test email sent to ${recipient}`);
};

run().catch((error) => {
  console.error(`Email test failed: ${error.message}`);
  process.exit(1);
});
