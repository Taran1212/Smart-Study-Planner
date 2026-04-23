import express from "express";
import {
  createSubject,
  deleteSubject,
  getSubjectById,
  getSubjects
} from "../controllers/subjectController.js";
import { protect } from "../middleware/authMiddleware.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router
  .route("/")
  .post(protect, asyncHandler(createSubject))
  .get(protect, asyncHandler(getSubjects));
router.get("/:id", protect, asyncHandler(getSubjectById));
router.delete("/:id", protect, asyncHandler(deleteSubject));

export default router;
