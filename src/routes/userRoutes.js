const express = require("express");

const userController = require("../controllers/userController");
const auth = require("../middlewares/auth");
const { requireRole } = require("../middlewares/roleGuard");

const router = express.Router();

router.use(auth, requireRole("user"));

router.get("/facilities", userController.getFacilities);
router.get("/facilities/:id", userController.getFacilityById);

router.post("/bookings", userController.createBooking);
router.get("/bookings", userController.getMyBookings);
router.get("/bookings/:id", userController.getMyBookingById);

module.exports = router;
