import { Router } from "express";
import * as instructorController from "../controllers/instructorController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  instructorCreateCourseSchema,
  instructorCreateQuizSchema,
  instructorIdParamSchema,
  instructorProfileSchema,
  instructorSettingsSchema
} from "../validators/instructorValidators.js";

const router = Router();

router.use(protect, requireRole("instructor"));

router.get("/courses", asyncHandler(instructorController.listCourses));
router.post(
  "/courses",
  instructorController.courseCreateJsonParser,
  validate({ body: instructorCreateCourseSchema }),
  asyncHandler(instructorController.createCourse)
);
router.delete(
  "/courses/:id",
  validate({ params: instructorIdParamSchema }),
  asyncHandler(instructorController.deleteCourse)
);

router.get("/students", asyncHandler(instructorController.listStudents));
router.get("/reviews", asyncHandler(instructorController.listReviews));
router.get("/quizzes", asyncHandler(instructorController.listQuizzes));
router.post(
  "/quizzes",
  validate({ body: instructorCreateQuizSchema }),
  asyncHandler(instructorController.createQuiz)
);
router.get("/analytics", asyncHandler(instructorController.analytics));

router.get("/profile", asyncHandler(instructorController.getProfile));
router.put(
  "/profile",
  validate({ body: instructorProfileSchema }),
  asyncHandler(instructorController.updateProfile)
);

router.get("/settings", asyncHandler(instructorController.getSettings));
router.put(
  "/settings",
  validate({ body: instructorSettingsSchema }),
  asyncHandler(instructorController.updateSettings)
);

export default router;
