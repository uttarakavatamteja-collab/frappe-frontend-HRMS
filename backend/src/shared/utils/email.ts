import nodemailer from 'nodemailer';
import { config } from '../config/config';
import { logger } from './logger';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    if (config.NODE_ENV === 'development') {
      // Use ethereal.email for dev
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: { user: 'ethereal_user', pass: 'ethereal_pass' },
      });
    } else {
      transporter = nodemailer.createTransport({
        host: 'smtp.resend.com',
        port: 465,
        secure: true,
        auth: { user: 'resend', pass: config.RESEND_API_KEY },
      });
    }
  }
  return transporter;
}

export async function sendEmail(options: EmailOptions): Promise<void> {
  try {
    const t = getTransporter();
    const info = await t.sendMail({
      from: options.from ?? `HRMS <${config.FROM_EMAIL}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    logger.info(`Email sent to ${options.to}: ${info.messageId}`);
  } catch (err) {
    logger.error('Failed to send email', { to: options.to, error: err });
    // Don't throw — email failure should not break request flow
  }
}
