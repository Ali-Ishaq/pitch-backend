const pool = require("../db/pool");

async function addSlot({ facilityId, startTime, endTime }) {
  const query = `
    INSERT INTO time_slots (facility_id, start_time, end_time)
    VALUES ($1, $2, $3)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [facilityId, startTime, endTime]);
  return rows[0];
}

async function getSlotsByFacility(facilityId) {
  const query = `
    SELECT *
    FROM time_slots
    WHERE facility_id = $1
    ORDER BY start_time ASC
  `;

  const { rows } = await pool.query(query, [facilityId]);
  return rows;
}

async function getSlotsByIdsAndFacility(slotIds, facilityId) {
  const query = `
    SELECT *
    FROM time_slots
    WHERE facility_id = $1
      AND id = ANY($2::uuid[])
    ORDER BY start_time ASC
  `;

  const { rows } = await pool.query(query, [facilityId, slotIds]);
  return rows;
}

async function deleteSlot(slotId, facilityId) {
  const query = `
    DELETE FROM time_slots
    WHERE id = $1 AND facility_id = $2
    RETURNING id, facility_id
  `;

  const { rows } = await pool.query(query, [slotId, facilityId]);
  return rows[0] || null;
}

module.exports = {
  addSlot,
  getSlotsByFacility,
  getSlotsByIdsAndFacility,
  deleteSlot,
};
