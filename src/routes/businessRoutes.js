const express = require("express");

const businessController = require("../controllers/businessController");
const auth = require("../middlewares/auth");
const { requireRole } = require("../middlewares/roleGuard");

const router = express.Router();

router.use(auth, requireRole("business"));

router.get("/facilities", businessController.getFacilities);
router.post("/facilities", businessController.createFacility);
router.get("/facilities/:id", businessController.getFacilityById);
router.put("/facilities/:id", businessController.updateFacility);
router.delete("/facilities/:id", businessController.deleteFacility);

router.post("/facilities/:id/slots", businessController.addFacilitySlot);
router.delete(
  "/facilities/:facilityId/slots/:slotId",
  businessController.deleteFacilitySlot,
);

router.get("/bookings", businessController.getBookings);
router.get("/bookings/:id", businessController.getBookingById);
router.patch("/bookings/:id/cancel", businessController.cancelBooking);

router.get("/stats", businessController.getStats);

module.exports = router;
