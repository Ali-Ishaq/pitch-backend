const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const { NODE_MAILER_USER, NODE_MAILER_PASS } = process.env;

  if (!NODE_MAILER_USER || !NODE_MAILER_PASS) {
    throw new Error("Nodemailer credentials are not fully configured");
  }

  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: NODE_MAILER_USER,
      pass: NODE_MAILER_PASS,
    },
  });

  return transporter;
}

async function sendOtpEmail(name, toEmail, otp) {
  const from = process.env.NODE_MAILER_USER;
  const otpExpiryMinutes = process.env.OTP_EXPIRY_MINUTES || "10";

  await getTransporter().sendMail({
    from,
    to: toEmail,
    subject: "Pitch - Email Verification Code",
    text: `Dear ${name},

Thank you for using Pitch.

Your one-time verification code is:

${otp}

This code is valid for ${otpExpiryMinutes} minutes.

If you did not request this verification, please ignore this email.

Regards,
Pitch Team`,
  });
}

module.exports = {
  sendOtpEmail,
};
