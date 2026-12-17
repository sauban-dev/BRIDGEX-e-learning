import { Router } from "express";
import * as studentController from "../controllers/studentController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  attemptQuizSchema,
  lastLessonSchema,
  reviewCourseSchema,
  studentCertParamSchema,
  studentIdParamSchema,
  studentLessonParamSchema,
  studentProfileSchema,
  studentSettingsSchema
} from "../validators/studentValidators.js";

const router = Router();

router.use(protect, requireRole("student"));

router.get("/overview", asyncHandler(studentController.overview));

router.get("/courses/mine", asyncHandler(studentController.myCourses));
router.get("/courses/catalog", asyncHandler(studentController.catalog));
router.post(
  "/courses/:id/enroll",
  validate({ params: studentIdParamSchema }),
  asyncHandler(studentController.enroll)
);
router.get(
  "/courses/:id/learn",
  validate({ params: studentIdParamSchema }),
  asyncHandler(studentController.getCourseLearning)
);
router.patch(
  "/courses/:id/last-lesson",
  validate({ params: studentIdParamSchema, body: lastLessonSchema }),
  asyncHandler(studentController.updateLastLesson)
);
router.post(
  "/courses/:id/lessons/:lessonId/complete",
  validate({ params: studentLessonParamSchema }),
  asyncHandler(studentController.completeLesson)
);
router.post(
  "/courses/:id/review",
  validate({ params: studentIdParamSchema, body: reviewCourseSchema }),
  asyncHandler(studentController.reviewCourse)
);
router.delete(
  "/courses/:id/review",
  validate({ params: studentIdParamSchema }),
  asyncHandler(studentController.deleteReview)
);

router.get("/quizzes", asyncHandler(studentController.listQuizzes));
router.post(
  "/quizzes/:id/attempt",
  validate({ params: studentIdParamSchema, body: attemptQuizSchema }),
  asyncHandler(studentController.attemptQuiz)
);

router.get("/certificates", asyncHandler(studentController.listCertificates));
router.get(
  "/certificates/:certId/pdf",
  validate({ params: studentCertParamSchema }),
  asyncHandler(studentController.downloadCertificatePdf)
);

router.get("/profile", asyncHandler(studentController.getProfile));
router.put(
  "/profile",
  validate({ body: studentProfileSchema }),
  asyncHandler(studentController.updateProfile)
);

router.get("/settings", asyncHandler(studentController.getSettings));
router.put(
  "/settings",
  validate({ body: studentSettingsSchema }),
  asyncHandler(studentController.updateSettings)
);

export default router;
