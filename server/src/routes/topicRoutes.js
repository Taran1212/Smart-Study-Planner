import express from "express";
import {
  addTopics,
  completeTopic,
  getTopicsBySubject
} from "../controllers/topicController.js";
import { protect } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.post("/", protect, asyncHandler(addTopics));
router.patch("/:id/complete", protect, asyncHandler(completeTopic));
router.get("/:subjectId", protect, asyncHandler(getTopicsBySubject));

export default router;
