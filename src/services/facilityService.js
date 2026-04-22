const pool = require("../db/pool");

async function createFacility({
  businessUserId,
  name,
  category,
  city,
  address,
  ratePerHour,
  operatingDays,
  description,
}) {
  const query = `
    INSERT INTO facilities (
      business_user_id,
      name,
      category,
      city,
      address,
      rate_per_hour,
      operating_days,
      description
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    businessUserId,
    name,
    category,
    city,
    address || null,
    ratePerHour,
    operatingDays,
    description || null,
  ]);

  return rows[0];
}

async function getFacilitiesByCity({ city, category }) {
  const conditions = ["is_active = TRUE"];
  const values = [];

  if (city) {
    values.push(city);
    conditions.push(`city ILIKE $${values.length}`);
  }

  if (category) {
    values.push(category);
    conditions.push(`category = $${values.length}`);
  }

  const query = `
    SELECT *
    FROM facilities
    WHERE ${conditions.join(" AND ")}
    ORDER BY created_at DESC
  `;

  const { rows } = await pool.query(query, values);
  return rows;
}

async function getFacilityById(id) {
  const query = `
    SELECT *
    FROM facilities
    WHERE id = $1
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function getFacilityByIdAndBusinessUser(id, businessUserId) {
  const query = `
    SELECT *
    FROM facilities
    WHERE id = $1 AND business_user_id = $2
    LIMIT 1
  `;

  const { rows } = await pool.query(query, [id, businessUserId]);
  return rows[0] || null;
}

async function getFacilitiesByBusinessUser(businessUserId) {
  const query = `
    SELECT *
    FROM facilities
    WHERE business_user_id = $1
    ORDER BY created_at DESC
  `;

  const { rows } = await pool.query(query, [businessUserId]);
  return rows;
}

async function updateFacility(id, updates) {
  const allowedFields = {
    name: "name",
    category: "category",
    city: "city",
    address: "address",
    rate_per_hour: "rate_per_hour",
    ratePerHour: "rate_per_hour",
    operating_days: "operating_days",
    operatingDays: "operating_days",
    description: "description",
    is_active: "is_active",
    isActive: "is_active",
  };

  const setClauses = [];
  const values = [];

  Object.keys(updates).forEach((key) => {
    if (allowedFields[key] !== undefined) {
      values.push(updates[key]);
      setClauses.push(`${allowedFields[key]} = $${values.length}`);
    }
  });

  if (setClauses.length === 0) {
    return getFacilityById(id);
  }

  values.push(id);

  const query = `
    UPDATE facilities
    SET ${setClauses.join(", ")}
    WHERE id = $${values.length}
    RETURNING *
  `;

  const { rows } = await pool.query(query, values);
  return rows[0] || null;
}

async function softDelete(id) {
  const query = `
    UPDATE facilities
    SET is_active = FALSE
    WHERE id = $1
    RETURNING *
  `;

  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

async function hardDelete(id) {
  const query = `
    DELETE FROM facilities
    WHERE id = $1
    RETURNING id
  `;

  const { rows } = await pool.query(query, [id]);
  return rows[0] || null;
}

module.exports = {
  createFacility,
  getFacilitiesByCity,
  getFacilityById,
  getFacilityByIdAndBusinessUser,
  getFacilitiesByBusinessUser,
  updateFacility,
  softDelete,
  hardDelete,
};
