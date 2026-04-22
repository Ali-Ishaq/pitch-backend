function generateOtp() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getOtpExpiryDate() {
  const otpExpiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || "10", 10);
  const expiryDate = new Date();
  expiryDate.setMinutes(expiryDate.getMinutes() + otpExpiryMinutes);
  return expiryDate;
}

function isOtpExpired(otpExpiresAt) {
  if (!otpExpiresAt) {
    return true;
  }

  return new Date(otpExpiresAt).getTime() < Date.now();
}

module.exports = {
  generateOtp,
  getOtpExpiryDate,
  isOtpExpired,
};
