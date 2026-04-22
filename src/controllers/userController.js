const facilityService = require("../services/facilityService");
const slotService = require("../services/slotService");
const bookingService = require("../services/bookingService");

const { sendSuccess, sendError } = require("../utils/responseHelper");

function parseTimeToMinutes(timeValue) {
  const [hours, minutes] = String(timeValue).split(":").map(Number);
  return hours * 60 + minutes;
}

function areSlotsConsecutive(sortedSlots) {
  for (let index = 0; index < sortedSlots.length - 1; index += 1) {
    const currentEnd = parseTimeToMinutes(sortedSlots[index].end_time);
    const nextStart = parseTimeToMinutes(sortedSlots[index + 1].start_time);

    if (currentEnd !== nextStart) {
      return false;
    }
  }

  return true;
}

function isDateStringValid(dateString) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(dateString));
}

async function getFacilities(req, res, next) {
  try {
    const { city, category } = req.query;
    const facilities = await facilityService.getFacilitiesByCity({
      city,
      category,
    });

    return sendSuccess(res, facilities);
  } catch (error) {
    return next(error);
  }
}

async function getFacilityById(req, res, next) {
  try {
    const { id } = req.params;

    const facility = await facilityService.getFacilityById(id);
    if (!facility || !facility.is_active) {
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

async function createBooking(req, res, next) {
  try {
    const {
      facility_id: facilityId,
      booking_date: bookingDate,
      slot_ids: slotIds,
    } = req.body;

    if (
      !facilityId ||
      !bookingDate ||
      !Array.isArray(slotIds) ||
      slotIds.length === 0
    ) {
      return sendError(
        res,
        "facility_id, booking_date and slot_ids[] are required",
        400,
      );
    }

    if (!isDateStringValid(bookingDate)) {
      return sendError(res, "booking_date must be in YYYY-MM-DD format", 400);
    }

    const normalizedSlotIds = slotIds.map((slotId) => String(slotId));
    const uniqueSlotIds = [...new Set(normalizedSlotIds)];

    if (uniqueSlotIds.length !== normalizedSlotIds.length) {
      return sendError(res, "slot_ids must not contain duplicates", 400);
    }

    const facility = await facilityService.getFacilityById(facilityId);
    if (!facility || !facility.is_active) {
      return sendError(res, "Facility not found or inactive", 404);
    }

    const selectedSlots = await slotService.getSlotsByIdsAndFacility(
      uniqueSlotIds,
      facilityId,
    );
    if (selectedSlots.length !== uniqueSlotIds.length) {
      return sendError(
        res,
        "One or more slot_ids are invalid for this facility",
        400,
      );
    }

    if (!areSlotsConsecutive(selectedSlots)) {
      return sendError(res, "Selected slots must be consecutive", 400);
    }

    const conflictBooking = await bookingService.checkConflict(
      facilityId,
      bookingDate,
      uniqueSlotIds,
    );
    if (conflictBooking) {
      return sendError(
        res,
        "Selected slots are already booked for this date",
        409,
      );
    }

    const startTime = selectedSlots[0].start_time;
    const endTime = selectedSlots[selectedSlots.length - 1].end_time;
    const totalAmount = Number(facility.rate_per_hour) * selectedSlots.length;

    const booking = await bookingService.createBooking({
      userId: req.user.id,
      facilityId,
      bookingDate,
      slotIds: uniqueSlotIds,
      startTime,
      endTime,
      totalAmount,
    });

    return sendSuccess(res, booking, 201);
  } catch (error) {
    return next(error);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const bookings = await bookingService.getBookingsByUser(req.user.id);
    return sendSuccess(res, bookings);
  } catch (error) {
    return next(error);
  }
}

async function getMyBookingById(req, res, next) {
  try {
    const { id } = req.params;

    const booking = await bookingService.getBookingByIdAndUser(id, req.user.id);
    if (!booking) {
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

module.exports = {
  getFacilities,
  getFacilityById,
  createBooking,
  getMyBookings,
  getMyBookingById,
};
