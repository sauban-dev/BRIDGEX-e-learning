import { Router } from "express";
import * as instructorController from "../controllers/instructorController.js";
import * as mediaController from "../controllers/mediaController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  uploadPdfMiddleware,
  uploadThumbnailMiddleware,
  uploadVideoMiddleware
} from "../services/storageService.js";
import {
  instructorCourseBodySchema,
  instructorCreateQuizSchema,
  instructorIdParamSchema,
  instructorProfileSchema,
  instructorSettingsSchema,
  instructorUpdateQuizSchema
} from "../validators/instructorValidators.js";

const router = Router();

router.use(protect, requireRole("instructor"));

router.post(
  "/media/thumbnail",
  uploadThumbnailMiddleware,
  asyncHandler(mediaController.uploadThumbnail)
);
router.post(
  "/media/pdf",
  uploadPdfMiddleware,
  asyncHandler(mediaController.uploadPdf)
);
router.post(
  "/media/video",
  uploadVideoMiddleware,
  asyncHandler(mediaController.uploadVideo)
);

router.get("/courses", asyncHandler(instructorController.listCourses));
router.get(
  "/courses/:id",
  validate({ params: instructorIdParamSchema }),
  asyncHandler(instructorController.getCourse)
);
router.post(
  "/courses",
  instructorController.courseCreateJsonParser,
  validate({ body: instructorCourseBodySchema }),
  asyncHandler(instructorController.createCourse)
);
router.put(
  "/courses/:id",
  instructorController.courseCreateJsonParser,
  validate({ params: instructorIdParamSchema, body: instructorCourseBodySchema }),
  asyncHandler(instructorController.updateCourse)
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
router.put(
  "/quizzes/:id",
  validate({ params: instructorIdParamSchema, body: instructorUpdateQuizSchema }),
  asyncHandler(instructorController.updateQuiz)
);
router.delete(
  "/quizzes/:id",
  validate({ params: instructorIdParamSchema }),
  asyncHandler(instructorController.deleteQuiz)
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
