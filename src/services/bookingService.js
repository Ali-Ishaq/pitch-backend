const pool = require("../db/pool");

async function createBooking({
  userId,
  facilityId,
  bookingDate,
  slotIds,
  startTime,
  endTime,
  totalAmount,
}) {
  const query = `
    INSERT INTO bookings (
      user_id,
      facility_id,
      booking_date,
      slots,
      start_time,
      end_time,
      total_amount
    )
    VALUES ($1, $2, $3, $4::uuid[], $5, $6, $7)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    userId,
    facilityId,
    bookingDate,
    slotIds,
    startTime,
    endTime,
    totalAmount,
  ]);

  return rows[0];
}

async function getBookingsByUser(userId) {
  const query = `
    SELECT
      b.*,
      f.name AS facility_name,
      f.city AS facility_city,
      f.category AS facility_category
    FROM bookings b
    INNER JOIN facilities f ON f.id = b.facility_id
    WHERE b.user_id = $1
    ORDER BY b.created_at DESC
  `;

  const { rows } = await pool.query(query, [userId]);
  return rows;
}

async function getBookingByIdAndUser(bookingId, userId) {
  const query = `
    SELECT
      b.*,
      f.name AS facility_name,
      f.city AS facility_city,
      f.address AS facility_address,
      f.category AS facility_category,
      f.rate_per_hour
    FROM bookings b
    INNER JOIN facilities f ON f.id = b.facility_id
    WHERE b.id = $1 AND b.user_id = $2
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [bookingId, userId]);
  return rows[0] || null;
}

async function getBookingsByFacility(facilityId) {
  const query = `
    SELECT b.*, u.name AS user_name, u.email AS user_email
    FROM bookings b
    INNER JOIN users u ON u.id = b.user_id
    WHERE b.facility_id = $1
    ORDER BY b.created_at DESC
  `;

  const { rows } = await pool.query(query, [facilityId]);
  return rows;
}

async function getBookingsByFacilityIds(facilityIds) {
  const query = `
    SELECT
      b.*,
      u.name AS user_name,
      u.email AS user_email,
      f.name AS facility_name,
      f.city AS facility_city
    FROM bookings b
    INNER JOIN users u ON u.id = b.user_id
    INNER JOIN facilities f ON f.id = b.facility_id
    WHERE b.facility_id = ANY($1::uuid[])
    ORDER BY b.created_at DESC
  `;

  const { rows } = await pool.query(query, [facilityIds]);
  return rows;
}

async function getBookingById(bookingId) {
  const query = `
    SELECT
      b.*,
      u.name AS user_name,
      u.email AS user_email,
      f.name AS facility_name,
      f.city AS facility_city,
      f.business_user_id
    FROM bookings b
    INNER JOIN users u ON u.id = b.user_id
    INNER JOIN facilities f ON f.id = b.facility_id
    WHERE b.id = $1
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [bookingId]);
  return rows[0] || null;
}

async function cancelBooking(bookingId, cancelledBy) {
  const query = `
    UPDATE bookings
    SET status = 'cancelled',
        cancelled_by = $2,
        cancelled_at = NOW()
    WHERE id = $1
      AND status = 'confirmed'
    RETURNING *
  `;

  const { rows } = await pool.query(query, [bookingId, cancelledBy]);
  return rows[0] || null;
}

async function checkConflict(facilityId, bookingDate, slotIds) {
  const query = `
    SELECT id
    FROM bookings
    WHERE facility_id = $1
      AND booking_date = $2
      AND status = 'confirmed'
      AND slots && $3::uuid[]
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [facilityId, bookingDate, slotIds]);
  return rows[0] || null;
}

module.exports = {
  createBooking,
  getBookingsByUser,
  getBookingByIdAndUser,
  getBookingsByFacility,
  getBookingsByFacilityIds,
  getBookingById,
  cancelBooking,
  checkConflict,
};
