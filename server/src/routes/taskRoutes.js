import express from "express";
import { getTasks, updateTaskStatus } from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.get("/", protect, asyncHandler(getTasks));
router.patch("/:id", protect, asyncHandler(updateTaskStatus));

export default router;
