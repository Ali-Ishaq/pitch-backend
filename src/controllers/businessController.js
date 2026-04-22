const pool = require("../db/pool");
const facilityService = require("../services/facilityService");
const slotService = require("../services/slotService");
const bookingService = require("../services/bookingService");

const { sendSuccess, sendError } = require("../utils/responseHelper");

const ALLOWED_CATEGORIES = new Set(["football", "cricket", "padel"]);

function parseTimeToMinutes(timeValue) {
  const [hours, minutes] = String(timeValue).split(":").map(Number);
  return hours * 60 + minutes;
}

function isTimeStringValid(value) {
  return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(String(value));
}

async function getFacilities(req, res, next) {
  try {
    const facilities = await facilityService.getFacilitiesByBusinessUser(
      req.user.id,
    );
    return sendSuccess(res, facilities);
  } catch (error) {
    return next(error);
  }
}

async function createFacility(req, res, next) {
  try {
    const {
      name,
      category,
      city,
      address,
      rate_per_hour: ratePerHour,
      operating_days: operatingDays,
      description,
    } = req.body;

    if (
      !name ||
      !category ||
      !city ||
      !address ||
      ratePerHour === undefined ||
      !operatingDays
    ) {
      return sendError(
        res,
        "name, category, city, address, rate_per_hour and operating_days[] are required",
        400,
      );
    }

    if (!ALLOWED_CATEGORIES.has(String(category))) {
      return sendError(res, "Invalid facility category", 400);
    }

    if (!Array.isArray(operatingDays) || operatingDays.length === 0) {
      return sendError(res, "operating_days must be a non-empty array", 400);
    }

    const rate = Number(ratePerHour);
    if (!Number.isFinite(rate) || rate <= 0) {
      return sendError(res, "rate_per_hour must be a positive number", 400);
    }

    const facility = await facilityService.createFacility({
      businessUserId: req.user.id,
      name,
      category,
      city,
      address,
      ratePerHour: rate,
      operatingDays,
      description,
    });

    return sendSuccess(res, facility, 201);
  } catch (error) {
    return next(error);
  }
}

async function getFacilityById(req, res, next) {
  try {
    const { id } = req.params;

    const facility = await facilityService.getFacilityByIdAndBusinessUser(
      id,
      req.user.id,
    );
    if (!facility) {
      return sendError(res, "Facility not found", 404);
    }

    const slots = await slotService.getSlotsByFacility(id);

    return sendSuccess(res, {
      facility,
      slots,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateFacility(req, res, next) {
  try {
    const { id } = req.params;

    const existingFacility =
      await facilityService.getFacilityByIdAndBusinessUser(id, req.user.id);
    if (!existingFacility) {
      return sendError(res, "Facility not found", 404);
    }

    const updates = { ...req.body };

    if (updates.category && !ALLOWED_CATEGORIES.has(String(updates.category))) {
      return sendError(res, "Invalid facility category", 400);
    }

    if (updates.operating_days !== undefined) {
      if (
        !Array.isArray(updates.operating_days) ||
        updates.operating_days.length === 0
      ) {
        return sendError(res, "operating_days must be a non-empty array", 400);
      }
    }

    if (updates.rate_per_hour !== undefined) {
      const rate = Number(updates.rate_per_hour);
      if (!Number.isFinite(rate) || rate <= 0) {
        return sendError(res, "rate_per_hour must be a positive number", 400);
      }
      updates.rate_per_hour = rate;
    }

    const updatedFacility = await facilityService.updateFacility(id, updates);
    return sendSuccess(res, updatedFacility);
  } catch (error) {
    return next(error);
  }
}

async function deleteFacility(req, res, next) {
  try {
    const { id } = req.params;

    const existingFacility =
      await facilityService.getFacilityByIdAndBusinessUser(id, req.user.id);
    if (!existingFacility) {
      return sendError(res, "Facility not found", 404);
    }

    const deletedFacility = await facilityService.softDelete(id);
    return sendSuccess(res, deletedFacility);
  } catch (error) {
    return next(error);
  }
}

async function addFacilitySlot(req, res, next) {
  try {
    const { id } = req.params;
    const { start_time: startTime, end_time: endTime } = req.body;

    if (!startTime || !endTime) {
      return sendError(res, "start_time and end_time are required", 400);
    }

    if (!isTimeStringValid(startTime) || !isTimeStringValid(endTime)) {
      return sendError(
        res,
        "start_time and end_time must be in HH:MM or HH:MM:SS format",
        400,
      );
    }

    if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
      return sendError(res, "end_time must be greater than start_time", 400);
    }

    const facility = await facilityService.getFacilityByIdAndBusinessUser(
      id,
      req.user.id,
    );
    if (!facility) {
      return sendError(res, "Facility not found", 404);
    }

    const slot = await slotService.addSlot({
      facilityId: id,
      startTime,
      endTime,
    });

    return sendSuccess(res, slot, 201);
  } catch (error) {
    if (error.code === "23505") {
      return sendError(
        res,
        "A slot with this start_time already exists for this facility",
        409,
      );
    }

    return next(error);
  }
}

async function deleteFacilitySlot(req, res, next) {
  try {
    const { facilityId, slotId } = req.params;

    const facility = await facilityService.getFacilityByIdAndBusinessUser(
      facilityId,
      req.user.id,
    );
    if (!facility) {
      return sendError(res, "Facility not found", 404);
    }

    const removedSlot = await slotService.deleteSlot(slotId, facilityId);
    if (!removedSlot) {
      return sendError(res, "Slot not found", 404);
    }

    return sendSuccess(res, removedSlot);
  } catch (error) {
    return next(error);
  }
}

async function getBookings(req, res, next) {
  try {
    const facilities = await facilityService.getFacilitiesByBusinessUser(
      req.user.id,
    );
    const facilityIds = facilities.map((facility) => facility.id);

    if (facilityIds.length === 0) {
      return sendSuccess(res, []);
    }

    const bookings = await bookingService.getBookingsByFacilityIds(facilityIds);
    return sendSuccess(res, bookings);
  } catch (error) {
    return next(error);
  }
}

async function getBookingById(req, res, next) {
  try {
    const { id } = req.params;

    const booking = await bookingService.getBookingById(id);
    if (!booking || booking.business_user_id !== req.user.id) {
      return sendError(res, "Booking not found", 404);
    }

    const slotDetails = await slotService.getSlotsByIdsAndFacility(
      booking.slots,
      booking.facility_id,
    );

    return sendSuccess(res, {
      ...booking,
      slot_details: slotDetails,
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const { id } = req.params;

    const booking = await bookingService.getBookingById(id);
    if (!booking || booking.business_user_id !== req.user.id) {
      return sendError(res, "Booking not found", 404);
    }

    if (booking.status === "cancelled") {
      return sendError(res, "Booking is already cancelled", 400);
    }

    const cancelledBooking = await bookingService.cancelBooking(
      id,
      req.user.id,
    );
    if (!cancelledBooking) {
      return sendError(res, "Unable to cancel booking", 400);
    }

    return sendSuccess(res, cancelledBooking);
  } catch (error) {
    return next(error);
  }
}

async function getStats(req, res, next) {
  try {
    const summaryQuery = `
      SELECT
        (SELECT COUNT(*)::INT FROM facilities WHERE business_user_id = $1) AS total_facilities,
        (
          SELECT COUNT(*)::INT
          FROM bookings b
          INNER JOIN facilities f ON f.id = b.facility_id
          WHERE f.business_user_id = $1
        ) AS total_bookings,
        (
          SELECT COALESCE(SUM(b.total_amount), 0)::NUMERIC(12, 2)
          FROM bookings b
          INNER JOIN facilities f ON f.id = b.facility_id
          WHERE f.business_user_id = $1
            AND b.status = 'confirmed'
        ) AS total_revenue
    `;

    const byFacilityQuery = `
      SELECT
        f.id,
        f.name,
        COUNT(b.id)::INT AS total_bookings,
        COALESCE(
          SUM(CASE WHEN b.status = 'confirmed' THEN b.total_amount ELSE 0 END),
          0
        )::NUMERIC(12, 2) AS revenue
      FROM facilities f
      LEFT JOIN bookings b ON b.facility_id = f.id
      WHERE f.business_user_id = $1
      GROUP BY f.id, f.name, f.created_at
      ORDER BY f.created_at DESC
    `;

    const [summaryResult, byFacilityResult] = await Promise.all([
      pool.query(summaryQuery, [req.user.id]),
      pool.query(byFacilityQuery, [req.user.id]),
    ]);

    return sendSuccess(res, {
      ...summaryResult.rows[0],
      bookings_per_facility: byFacilityResult.rows,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getFacilities,
  createFacility,
  getFacilityById,
  updateFacility,
  deleteFacility,
  addFacilitySlot,
  deleteFacilitySlot,
  getBookings,
  getBookingById,
  cancelBooking,
  getStats,
};
