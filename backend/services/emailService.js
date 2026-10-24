const nodemailer = require('nodemailer');
const User = require('../models/User');
const Device = require('../models/Device');
const { getActiveAnalyzingCaregiverEmails, getActiveAnalyzingCaregivers } = require('../socket/activeCaregiverRegistry');
const { generateAlertHtml, generateAlertText } = require('../utils/emailTemplates');

// Lazy-initialized nodemailer transporter
let transporter = null;

/**
 * Initialize or get existing Nodemailer transporter
 */
const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';

  const transportOptions = {
    host,
    port,
    secure,
    auth: user && pass ? { user, pass } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  };

  transporter = nodemailer.createTransporter ? nodemailer.createTransporter(transportOptions) : nodemailer.createTransport(transportOptions);
  return transporter;
};

/**
 * Reset transporter (useful when environment variables change or in tests)
 */
const resetTransporter = () => {
  transporter = null;
};

/**
 * Check if SMTP configuration has valid user/pass credentials
 */
const isSmtpConfigured = () => {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
};

/**
 * Check if email notifications are enabled globally
 */
const isEmailEnabled = () => {
  return process.env.ENABLE_EMAIL_ALERTS === 'true';
};

/**
 * Verify SMTP connection with the mail server
 */
const verifySmtpConnection = async () => {
  if (!isSmtpConfigured()) {
    return {
      connected: false,
      message: 'SMTP credentials (SMTP_USER / SMTP_PASS) not configured in .env',
    };
  }

  try {
    const currentTransporter = getTransporter();
    await currentTransporter.verify();
    return {
      connected: true,
      message: 'SMTP transporter verified successfully',
    };
  } catch (error) {
    return {
      connected: false,
      message: error.message,
    };
  }
};

/**
 * Resolve target recipient emails for a specific device:
 * 1. Caregivers & Family members currently logged in and actively analyzing the device via dashboard / WebSocket.
 * 2. Caregivers & Family members assigned to this device in MongoDB.
 * 3. Registered Caregiver, Family, and Doctor accounts in MongoDB.
 * 4. Explicit recipient override (if provided).
 * 5. Fallback ALERT_EMAIL_RECIPIENTS (.env) only if no caregiver account is registered or active.
 *
 * @param {String} deviceId Target device ID (e.g. 'ESP32-001')
 * @param {Array<String>|String} explicitRecipients Optional explicit recipient override
 */
const resolveRecipients = async (deviceId = 'ESP32-001', explicitRecipients = null) => {
  const recipientSet = new Set();
  const normalizedDeviceId = String(deviceId || 'ESP32-001').trim().toUpperCase();

  // 1. Check caregivers/family members currently logged in and analyzing this device in real time
  try {
    const activeAnalyzingEmails = getActiveAnalyzingCaregiverEmails(normalizedDeviceId);
    if (activeAnalyzingEmails.length > 0) {
      activeAnalyzingEmails.forEach((email) => {
        recipientSet.add(email.toLowerCase());
      });
      console.log(
        `[EmailService] 🎯 Found ${activeAnalyzingEmails.length} active logged-in caregiver(s) analyzing ${normalizedDeviceId}: [${activeAnalyzingEmails.join(', ')}]`
      );
    }
  } catch (err) {
    console.warn(`[EmailService] Could not check active analyzing caregivers: ${err.message}`);
  }

  // 2. Add explicit recipients if passed directly
  if (explicitRecipients) {
    const list = Array.isArray(explicitRecipients) ? explicitRecipients : String(explicitRecipients).split(',');
    list.forEach((email) => {
      const trimmed = email.trim().toLowerCase();
      if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        recipientSet.add(trimmed);
      }
    });
  }

  // 3. Query MongoDB for caregivers assigned to this specific device or registered caregivers
  try {
    const users = await User.find({
      $or: [
        { assignedDevices: normalizedDeviceId },
        { role: 'caregiver' },
      ],
      email: { $exists: true, $ne: null },
    })
      .select('email role name')
      .lean();

    users.forEach((u) => {
      if (u.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.email.trim())) {
        recipientSet.add(u.email.trim().toLowerCase());
      }
    });
  } catch (err) {
    console.warn(`[EmailService] Could not fetch caregiver recipients from DB: ${err.message}`);
  }

  // 4. Fallback to .env list only if no caregiver was resolved
  if (recipientSet.size === 0 && process.env.ALERT_EMAIL_RECIPIENTS) {
    process.env.ALERT_EMAIL_RECIPIENTS.split(',').forEach((email) => {
      const trimmed = email.trim().toLowerCase();
      if (trimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        recipientSet.add(trimmed);
      }
    });
  }

  return Array.from(recipientSet);
};

/**
 * Generate email subject line based on alert type and device
 */
const getSubjectForAlert = (type, deviceId = 'ESP32-001', severity = 'WARNING') => {
  const normalizedSeverity = String(severity || 'WARNING').toUpperCase();
  switch (type) {
    case 'FALL':
      return `🚨 [CRITICAL ALERT] SmartCare: Fall Detected on Device ${deviceId}`;
    case 'HIGH_HEART_RATE':
      return `⚠️ [${normalizedSeverity}] SmartCare: High Heart Rate Alert on ${deviceId}`;
    case 'LOW_HEART_RATE':
      return `⚠️ [${normalizedSeverity}] SmartCare: Low Heart Rate Alert on ${deviceId}`;
    case 'GPS_LOST':
      return `📍 [WARNING] SmartCare: GPS Signal Lost on ${deviceId}`;
    case 'DEVICE_OFFLINE':
      return `🔌 [WARNING] SmartCare: Device ${deviceId} Offline`;
    default:
      return `📢 [${normalizedSeverity}] SmartCare Alert: ${type} on ${deviceId}`;
  }
};

/**
 * Send an email alert for a given alert event
 * @param {Object} options
 * @param {String} options.type Alert type ('FALL', 'HIGH_HEART_RATE', 'LOW_HEART_RATE', 'GPS_LOST', 'DEVICE_OFFLINE')
 * @param {Object} options.alert Alert document or object
 * @param {Object} options.fallEvent Optional fall event details
 * @param {Object} options.vitals Optional sensor reading / vitals
 * @param {Array<String>|String} options.recipients Optional custom recipient email(s)
 * @param {Boolean} options.force Force sending even if ENABLE_EMAIL_ALERTS=false (used for test endpoint)
 */
const sendEmailAlert = async (options = {}) => {
  const {
    type = 'FALL',
    alert = {},
    fallEvent = null,
    vitals = null,
    recipients = null,
    force = false,
  } = options;

  const enabled = isEmailEnabled();

  // Check if disabled by default
  if (!enabled && !force) {
    console.log(
      `[EmailService] Email alert skipped for [${type}] (ENABLE_EMAIL_ALERTS is false by default).`
    );
    return {
      sent: false,
      skipped: true,
      reason: 'Email alerts are currently disabled (ENABLE_EMAIL_ALERTS=false).',
    };
  }

  const deviceId = alert?.deviceId || fallEvent?.deviceId || vitals?.deviceId || 'ESP32-001';
  const targetRecipients = await resolveRecipients(deviceId, recipients);

  if (targetRecipients.length === 0) {
    console.warn(`[EmailService] No valid caregiver/family recipient emails found for alert [${type}] on ${deviceId}.`);
    return {
      sent: false,
      skipped: true,
      reason: 'No caregiver/family recipient email addresses found.',
    };
  }

  const subject = getSubjectForAlert(type, deviceId, alert?.severity);
  const html = generateAlertHtml({ type, alert, fallEvent, vitals });
  const text = generateAlertText({ type, alert, fallEvent, vitals });
  const from = process.env.EMAIL_FROM || `"SmartCare Emergency Alerts" <${process.env.SMTP_USER || 'noreply@smartcare.health'}>`;

  // If SMTP is not fully configured (e.g. in local development or test without live credentials)
  if (!isSmtpConfigured()) {
    console.log(
      `[EmailService (Simulation)] Simulating email dispatch to Caregiver(s) [${targetRecipients.join(', ')}]: Subject "${subject}"`
    );
    return {
      sent: true,
      simulated: true,
      messageId: `simulated-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      recipients: targetRecipients,
      subject,
    };
  }

  // Send via Nodemailer Transporter to the Caregiver/Family member(s)
  try {
    const currentTransporter = getTransporter();
    const info = await currentTransporter.sendMail({
      from,
      to: targetRecipients.join(', '),
      subject,
      text,
      html,
    });

    console.log(
      `[EmailService] ✅ Email alert sent to Caregiver(s) [${targetRecipients.join(', ')}] for [${type}]: messageId=${info.messageId}`
    );

    return {
      sent: true,
      simulated: false,
      messageId: info.messageId,
      recipients: targetRecipients,
      subject,
    };
  } catch (error) {
    console.error(`[EmailService] ❌ Error dispatching email alert to [${targetRecipients.join(', ')}] for [${type}]: ${error.message}`);
    return {
      sent: false,
      error: error.message,
      recipients: targetRecipients,
    };
  }
};

/**
 * Send an email verification code (OTP) to a newly registering user
 * @param {Object} options
 * @param {String} options.email Target recipient email address
 * @param {String} options.otp 6-digit verification code
 * @param {String} options.name User full name
 * @returns {Promise<{ sent: Boolean, messageId: String, message: String }>}
 */
const sendVerificationOtpEmail = async ({ email, otp, name = 'Caregiver' }) => {
  if (!email || !otp) {
    throw new Error('Email address and OTP code are required');
  }

  const currentTransporter = getTransporter();
  const fromAddress = process.env.EMAIL_FROM || `"SmartCare Security" <${process.env.SMTP_USER || 'noreply@smartcare.health'}>`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>SmartCare Email Verification</title>
      <style>
        body { margin: 0; padding: 0; background-color: #F8F8FA; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
        .container { max-width: 580px; margin: 30px auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #E4E4E7; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); }
        .header { background: linear-gradient(135deg, #6C2BD9 0%, #4C1D95 100%); padding: 32px 28px; text-align: center; color: #FFFFFF; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
        .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.9; }
        .content { padding: 36px 32px; color: #18181B; }
        .greeting { font-size: 16px; font-weight: 600; margin-bottom: 12px; }
        .text { font-size: 14px; line-height: 1.6; color: #52525B; margin-bottom: 24px; }
        .otp-box { background-color: #F3EEFF; border: 2px dashed #6C2BD9; border-radius: 12px; padding: 20px; text-align: center; margin: 28px 0; }
        .otp-label { font-size: 12px; font-weight: 600; color: #6C2BD9; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
        .otp-code { font-size: 36px; font-weight: 800; color: #4C1D95; letter-spacing: 10px; font-family: 'Courier New', Courier, monospace; margin: 0; }
        .footer { background-color: #FAF9FD; border-top: 1px solid #E4E4E7; padding: 20px 32px; text-align: center; font-size: 12px; color: #71717A; line-height: 1.5; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>SmartCare Verification</h1>
          <p>IoT-Based Real-Time Health and Fall Monitoring</p>
        </div>
        <div class="content">
          <div class="greeting">Hello ${name},</div>
          <div class="text">
            Thank you for registering on <strong>SmartCare</strong>. To verify your email address and activate your account, please enter the following 6-digit verification code in the registration screen:
          </div>
          
          <div class="otp-box">
            <div class="otp-label">Your 6-Digit Verification Code</div>
            <div class="otp-code">${otp}</div>
          </div>

          <div class="text" style="margin-bottom: 0; font-size: 13px; color: #71717A;">
            ⏱️ <strong>Note:</strong> This verification code is valid for <strong>10 minutes</strong>. If you did not request to create a SmartCare account, you can safely disregard this email.
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} SmartCare Health System. All rights reserved.<br>
          Automated account security transmission.
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `SmartCare Email Verification\n\nHello ${name},\n\nYour 6-digit verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nSmartCare Health Team`;

  const mailOptions = {
    from: fromAddress,
    to: email,
    subject: `🔐 ${otp} is your SmartCare verification code`,
    html,
    text,
  };

  const info = await currentTransporter.sendMail(mailOptions);
  console.log(`[EmailService] Verification OTP email dispatched to ${email}. MessageId: ${info.messageId}`);
  return {
    sent: true,
    messageId: info.messageId,
    message: `Verification code sent to ${email}`,
  };
};

/**
 * Send a 6-digit password reset OTP email
 * @param {Object} options
 * @param {String} options.email Target recipient email address
 * @param {String} options.otp 6-digit verification code
 * @param {String} options.name User full name
 * @returns {Promise<{ sent: Boolean, messageId: String, message: String }>}
 */
const sendPasswordResetOtpEmail = async ({ email, otp, name = 'Caregiver' }) => {
  if (!email || !otp) {
    throw new Error('Email address and OTP code are required');
  }

  const currentTransporter = getTransporter();
  const fromAddress = process.env.EMAIL_FROM || `"SmartCare Security" <${process.env.SMTP_USER || 'noreply@smartcare.health'}>`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>SmartCare Password Reset</title>
      <style>
        body { margin: 0; padding: 0; background-color: #F8F8FA; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
        .container { max-width: 580px; margin: 30px auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #E4E4E7; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05); }
        .header { background: linear-gradient(135deg, #6C2BD9 0%, #4C1D95 100%); padding: 32px 28px; text-align: center; color: #FFFFFF; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.5px; }
        .header p { margin: 6px 0 0; font-size: 13px; opacity: 0.9; }
        .content { padding: 36px 32px; color: #18181B; }
        .greeting { font-size: 16px; font-weight: 600; margin-bottom: 12px; }
        .text { font-size: 14px; line-height: 1.6; color: #52525B; margin-bottom: 24px; }
        .otp-box { background-color: #F3EEFF; border: 2px dashed #6C2BD9; border-radius: 12px; padding: 20px; text-align: center; margin: 28px 0; }
        .otp-label { font-size: 12px; font-weight: 600; color: #6C2BD9; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
        .otp-code { font-size: 36px; font-weight: 800; color: #4C1D95; letter-spacing: 10px; font-family: 'Courier New', Courier, monospace; margin: 0; }
        .footer { background-color: #FAF9FD; border-top: 1px solid #E4E4E7; padding: 20px 32px; text-align: center; font-size: 12px; color: #71717A; line-height: 1.5; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>SmartCare Security</h1>
          <p>Password Reset Verification</p>
        </div>
        <div class="content">
          <div class="greeting">Hello ${name},</div>
          <div class="text">
            We received a request to reset the password for your <strong>SmartCare</strong> caregiver account. Use the following 6-digit verification code to complete your password reset:
          </div>
          
          <div class="otp-box">
            <div class="otp-label">Your Password Reset Code</div>
            <div class="otp-code">${otp}</div>
          </div>

          <div class="text" style="margin-bottom: 0; font-size: 13px; color: #71717A;">
            ⏱️ <strong>Note:</strong> This verification code is valid for <strong>10 minutes</strong>. If you did not request a password reset, please disregard this email and ensure your account credentials remain secure.
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} SmartCare Health System. All rights reserved.<br>
          Automated account security transmission.
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `SmartCare Password Reset\n\nHello ${name},\n\nYour 6-digit password reset code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not request this, you can safely ignore this email.\n\nSmartCare Health Team`;

  const mailOptions = {
    from: fromAddress,
    to: email,
    subject: `🔐 ${otp} is your SmartCare password reset code`,
    html,
    text,
  };

  const info = await currentTransporter.sendMail(mailOptions);
  console.log(`[EmailService] Password reset OTP email dispatched to ${email}. MessageId: ${info.messageId}`);
  return {
    sent: true,
    messageId: info.messageId,
    message: `Password reset code sent to ${email}`,
  };
};

/**
 * Get notification service health & status
 */
const getServiceStatus = () => {
  return {
    emailEnabled: isEmailEnabled(),
    smtpConfigured: isSmtpConfigured(),
    smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
    smtpPort: parseInt(process.env.SMTP_PORT, 10) || 587,
    smtpUser: process.env.SMTP_USER ? `${process.env.SMTP_USER.replace(/(.{3}).*(@.*)/, '$1***$2')}` : null,
    fromAddress: process.env.EMAIL_FROM || '"SmartCare Emergency Alerts" <noreply@smartcare.health>',
    configuredRecipients: process.env.ALERT_EMAIL_RECIPIENTS || null,
    supportedAlertTypes: [
      'FALL',
      'HIGH_HEART_RATE',
      'LOW_HEART_RATE',
      'GPS_LOST',
      'DEVICE_OFFLINE',
    ],
  };
};

module.exports = {
  getTransporter,
  resetTransporter,
  isSmtpConfigured,
  isEmailEnabled,
  verifySmtpConnection,
  resolveRecipients,
  getSubjectForAlert,
  sendEmailAlert,
  sendVerificationOtpEmail,
  sendPasswordResetOtpEmail,
  getServiceStatus,
};
