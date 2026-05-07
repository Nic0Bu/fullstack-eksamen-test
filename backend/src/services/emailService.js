const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendVerificationEmail = async (toEmail, code) => {
  const verifyUrl = `${process.env.CLIENT_URL}/verify-email?code=${code}`;
  await transporter.sendMail({
    from: `"Spanish Poker Dice" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Verify your email',
    html: `
      <h2>Welcome to Spanish Poker Dice!</h2>
      <p>Click the link below to verify your email. The link expires in 15 minutes.</p>
      <a href="${verifyUrl}">${verifyUrl}</a>
      <p>If you did not register, ignore this email.</p>
    `,
  });
};

const sendPasswordResetEmail = async (toEmail, code) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password?code=${code}`;
  await transporter.sendMail({
    from: `"Spanish Poker Dice" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: 'Reset your password',
    html: `
      <h2>Password Reset</h2>
      <p>Click the link below to reset your password. The link expires in 15 minutes.</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>If you did not request this, ignore this email.</p>
    `,
  });
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
