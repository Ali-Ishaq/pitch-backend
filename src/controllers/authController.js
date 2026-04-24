const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const userService = require("../services/userService");

const {
  generateOtp,
  getOtpExpiryDate,
  isOtpExpired,
} = require("../utils/otpHelper");
const { sendOtpEmail } = require("../utils/emailService");
const { sendSuccess, sendError } = require("../utils/responseHelper");

const ALLOWED_ROLES = new Set(["user", "business"]);

function isEmailValid(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

function isRoleValid(role) {
  return ALLOWED_ROLES.has(role);
}

async function register(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role,
      business_name: businessName,
    } = req.body;

    if (!name || !email || !password || !role) {
      return sendError(res, "name, email, password and role are required", 400);
    }

    if (!isEmailValid(email)) {
      return sendError(res, "Invalid email format", 400);
    }

    if (String(password).length < 6) {
      return sendError(res, "Password must be at least 6 characters", 400);
    }

    if (!isRoleValid(role)) {
      return sendError(res, "role must be one of: user, business", 400);
    }

    if (role === "business" && !businessName) {
      return sendError(res, "business_name is required for business role", 400);
    }

    const normalizedEmail = email.toLowerCase();
    const existingUser = await userService.findByEmail(normalizedEmail);
    if (existingUser) {
      if (!existingUser.is_verified) {
        return sendError(res, "Email already registered", 409);
      }

      return sendError(res, "Email already registered", 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otp = generateOtp();
    const otpExpiresAt = getOtpExpiryDate();

    const createdUser = await userService.createUser({
      name,
      email: normalizedEmail,
      password: passwordHash,
      role,
      businessName,
      otp,
      otpExpiresAt,
    });

    await sendOtpEmail(name, normalizedEmail, otp);

    return sendSuccess(
      res,
      {
        message: "Registration successful. OTP sent to email.",
        role,
        user: createdUser,
      },
      201,
    );
  } catch (error) {
    if (error.code === "23505") {
      return sendError(res, "Email already registered", 409);
    }

    return next(error);
  }
}

async function verifyOtp(req, res, next) {
  try {
    const { email, otp, role } = req.body;

    if (!email || !otp || !role) {
      return sendError(res, "email, otp and role are required", 400);
    }

    if (!isRoleValid(role)) {
      return sendError(res, "role must be one of: user, business", 400);
    }

    const existingUser = await userService.findByEmailAndRole(
      email.toLowerCase(),
      role,
    );
    if (!existingUser) {
      return sendError(res, "User not found", 404);
    }

    if (existingUser.is_verified) {
      return sendSuccess(res, {
        message: "Account already verified",
      });
    }

    if (!existingUser.otp || existingUser.otp !== String(otp)) {
      return sendError(res, "Invalid OTP", 400);
    }

    if (isOtpExpired(existingUser.otp_expires_at)) {
      return sendError(res, "OTP has expired", 400);
    }

    const verifiedUser = await userService.verifyUserById(existingUser.id);

    return sendSuccess(res, {
      message: "OTP verified successfully",
      role,
      user: verifiedUser,
    });
  } catch (error) {
    return next(error);
  }
}

async function resendOtp(req, res, next) {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      return sendError(res, "email and role are required", 400);
    }

    if (!isEmailValid(email)) {
      return sendError(res, "Invalid email format", 400);
    }

    if (!isRoleValid(role)) {
      return sendError(res, "role must be one of: user, business", 400);
    }

    const normalizedEmail = email.toLowerCase();
    const existingUser = await userService.findByEmailAndRole(
      normalizedEmail,
      role,
    );

    if (!existingUser) {
      return sendError(res, "User not found", 404);
    }

    if (existingUser.is_verified) {
      return sendError(res, "Account is already verified. Please login.", 400);
    }

    const otp = generateOtp();
    const otpExpiresAt = getOtpExpiryDate();

    await userService.updateOtpById(existingUser.id, otp, otpExpiresAt);
    await sendOtpEmail(existingUser.name, normalizedEmail, otp);

    return sendSuccess(res, {
      message: "A new OTP has been sent to your email",
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, "email and password are required", 400);
    }

    const existingUser = await userService.findByEmail(email.toLowerCase());
    if (!existingUser) {
      return sendError(res, "Invalid credentials", 401);
    }

    if (!existingUser.is_verified) {
      return sendError(
        res,
        "Please verify your email with OTP before logging in",
        403,
        {
          email: existingUser.email,
          role: existingUser.role,
        },
      );
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      existingUser.password,
    );
    if (!isPasswordCorrect) {
      return sendError(res, "Invalid credentials", 401);
    }

    if (!process.env.JWT_SECRET) {
      return sendError(res, "JWT configuration missing", 500);
    }

    const token = jwt.sign(
      {
        id: existingUser.id,
        email: existingUser.email,
        role: existingUser.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      },
    );

    return sendSuccess(res, {
      token,
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
};
