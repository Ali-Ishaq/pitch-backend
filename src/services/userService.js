const pool = require("../db/pool");

async function createUser({
  name,
  email,
  password,
  role,
  businessName,
  otp,
  otpExpiresAt,
}) {
  const query = `
    INSERT INTO users (name, email, password, role, business_name, otp, otp_expires_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, name, email, role, business_name, is_verified, created_at
  `;

  const { rows } = await pool.query(query, [
    name,
    email,
    password,
    role,
    businessName || null,
    otp,
    otpExpiresAt,
  ]);

  return rows[0];
}

async function findByEmail(email) {
  const query = `
    SELECT
      id,
      name,
      email,
      password,
      role,
      business_name,
      is_verified,
      otp,
      otp_expires_at,
      created_at
    FROM users
    WHERE email = $1
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [email]);
  return rows[0] || null;
}

async function findByEmailAndRole(email, role) {
  const query = `
    SELECT
      id,
      name,
      email,
      password,
      role,
      business_name,
      is_verified,
      otp,
      otp_expires_at,
      created_at
    FROM users
    WHERE email = $1 AND role = $2
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [email, role]);
  return rows[0] || null;
}

async function verifyUserById(id) {
  const query = `
    UPDATE users
    SET is_verified = TRUE,
        otp = NULL,
        otp_expires_at = NULL
    WHERE id = $1
    RETURNING id, name, email, role, business_name, is_verified, created_at
  `;

  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function updateOtpById(id, otp, otpExpiresAt) {
  const query = `
    UPDATE users
    SET otp = $2,
        otp_expires_at = $3
    WHERE id = $1
    RETURNING id, name, email, role, business_name, is_verified, created_at
  `;

  const { rows } = await pool.query(query, [id, otp, otpExpiresAt]);
  return rows[0] || null;
}

async function deleteUserByIdAndRole(id, role) {
  const query = `
    DELETE FROM users
    WHERE id = $1 AND role = $2
    RETURNING id
  `;

  const { rows } = await pool.query(query, [id, role]);
  return rows[0] || null;
}

async function getUsersByRole(role) {
  const query = `
    SELECT id, name, email, role, business_name, is_verified, created_at
    FROM users
    WHERE role = $1
    ORDER BY created_at DESC
  `;

  const { rows } = await pool.query(query, [role]);
  return rows;
}

module.exports = {
  createUser,
  findByEmail,
  findByEmailAndRole,
  verifyUserById,
  updateOtpById,
  deleteUserByIdAndRole,
  getUsersByRole,
};
