const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

async function testSmtp() {
  console.log('Testing SMTP with User:', process.env.SMTP_USER);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    await transporter.verify();
    console.log('✅ SMTP connection verified successfully with Gmail servers!');
    
    const info = await transporter.sendMail({
      from: `"SmartCare Health" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER,
      subject: 'SmartCare Email Verification - Nodemailer Test',
      html: `<h2>SmartCare Verification Code Test</h2><p>Your verification code is: <strong>123456</strong></p>`,
    });
    console.log('✅ Test email sent! MessageId:', info.messageId);
  } catch (err) {
    console.error('❌ SMTP Error:', err);
  }
}

testSmtp();
