const pool = require("../db/pool");

async function getPlatformStats() {
  const query = `
    SELECT
      (SELECT COUNT(*)::INT FROM users WHERE role = 'user') AS total_users,
      (SELECT COUNT(*)::INT FROM users WHERE role = 'business') AS total_business_users,
      (SELECT COUNT(*)::INT FROM facilities) AS total_facilities,
      (SELECT COUNT(*)::INT FROM bookings) AS total_bookings,
      (
        SELECT COALESCE(SUM(total_amount), 0)::NUMERIC(12, 2)
        FROM bookings
        WHERE status = 'confirmed'
      ) AS total_revenue
  `;

  const { rows } = await pool.query(query);
  return rows[0];
}

async function getAllUsers() {
  const query = `
    SELECT id, name, email, role, is_verified, created_at
    FROM users
    WHERE role = 'user'
    ORDER BY created_at DESC
  `;

  const { rows } = await pool.query(query);
  return rows;
}

async function getAllBusinessUsers() {
  const query = `
    SELECT id, name, email, role, business_name, is_verified, created_at
    FROM users
    WHERE role = 'business'
    ORDER BY created_at DESC
  `;

  const { rows } = await pool.query(query);
  return rows;
}

async function getAllFacilities() {
  const query = `
    SELECT
      f.*,
      b.name AS business_user_name,
      b.email AS business_user_email,
      b.business_name
    FROM facilities f
    INNER JOIN users b ON b.id = f.business_user_id AND b.role = 'business'
    ORDER BY f.created_at DESC
  `;

  const { rows } = await pool.query(query);
  return rows;
}

module.exports = {
  getPlatformStats,
  getAllUsers,
  getAllBusinessUsers,
  getAllFacilities,
};
