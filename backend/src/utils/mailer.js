const nodemailer = require('nodemailer');
const env = require('../config/env');
const logger = require('./logger');

let transport = null;
if (env.SMTP_HOST) {
  transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
}

// In tests, messages are captured here so flows can be asserted without sending anything.
const outbox = [];

async function sendMail({ to, subject, text }) {
  if (env.isTest) {
    outbox.push({ to, subject, text });
    return;
  }
  if (transport) {
    await transport.sendMail({ from: env.MAIL_FROM, to, subject, text });
    return;
  }
  if (env.isProd) {
    logger.warn(`SMTP is not configured; email to ${to} was not sent.`);
    return;
  }
  logger.info(`--- email (SMTP not configured) ---\nTo: ${to}\nSubject: ${subject}\n${text}\n---`);
}

module.exports = { sendMail, outbox };
