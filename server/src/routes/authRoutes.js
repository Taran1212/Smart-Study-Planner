import express from "express";
import {
  getProfile,
  login,
  signup,
  updateDailyAvailability
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.post("/signup", asyncHandler(signup));
router.post("/login", asyncHandler(login));
router.get("/me", protect, asyncHandler(getProfile));
router.patch("/preferences", protect, asyncHandler(updateDailyAvailability));

export default router;
