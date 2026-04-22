const adminService = require("../services/adminService");
const userService = require("../services/userService");
const facilityService = require("../services/facilityService");

const { sendSuccess, sendError } = require("../utils/responseHelper");

async function getStats(req, res, next) {
  try {
    const stats = await adminService.getPlatformStats();
    return sendSuccess(res, stats);
  } catch (error) {
    return next(error);
  }
}

async function getUsers(req, res, next) {
  try {
    const users = await adminService.getAllUsers();
    return sendSuccess(res, users);
  } catch (error) {
    return next(error);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    const deletedUser = await userService.deleteUserByIdAndRole(id, "user");
    if (!deletedUser) {
      return sendError(res, "User not found", 404);
    }

    return sendSuccess(res, deletedUser);
  } catch (error) {
    return next(error);
  }
}

async function getBusinessUsers(req, res, next) {
  try {
    const businessUsers = await adminService.getAllBusinessUsers();
    return sendSuccess(res, businessUsers);
  } catch (error) {
    return next(error);
  }
}

async function deleteBusinessUser(req, res, next) {
  try {
    const { id } = req.params;

    const deletedBusinessUser = await userService.deleteUserByIdAndRole(
      id,
      "business",
    );
    if (!deletedBusinessUser) {
      return sendError(res, "Business user not found", 404);
    }

    return sendSuccess(res, deletedBusinessUser);
  } catch (error) {
    return next(error);
  }
}

async function getFacilities(req, res, next) {
  try {
    const facilities = await adminService.getAllFacilities();
    return sendSuccess(res, facilities);
  } catch (error) {
    return next(error);
  }
}

async function deleteFacility(req, res, next) {
  try {
    const { id } = req.params;

    const deletedFacility = await facilityService.hardDelete(id);
    if (!deletedFacility) {
      return sendError(res, "Facility not found", 404);
    }

    return sendSuccess(res, deletedFacility);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getStats,
  getUsers,
  deleteUser,
  getBusinessUsers,
  deleteBusinessUser,
  getFacilities,
  deleteFacility,
};
