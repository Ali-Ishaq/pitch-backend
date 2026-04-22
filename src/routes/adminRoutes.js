const express = require("express");

const adminController = require("../controllers/adminController");
const auth = require("../middlewares/auth");
const { requireRole } = require("../middlewares/roleGuard");

const router = express.Router();

router.use(auth, requireRole("admin"));

router.get("/stats", adminController.getStats);

router.get("/users", adminController.getUsers);
router.delete("/users/:id", adminController.deleteUser);

router.get("/business-users", adminController.getBusinessUsers);
router.delete("/business-users/:id", adminController.deleteBusinessUser);

router.get("/facilities", adminController.getFacilities);
router.delete("/facilities/:id", adminController.deleteFacility);

module.exports = router;
