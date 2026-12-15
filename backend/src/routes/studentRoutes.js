import { Router } from "express";
import * as studentController from "../controllers/studentController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  attemptQuizSchema,
  studentIdParamSchema,
  studentProfileSchema,
  studentSettingsSchema,
  updateProgressSchema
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
router.patch(
  "/courses/:id/progress",
  validate({ params: studentIdParamSchema, body: updateProgressSchema }),
  asyncHandler(studentController.updateProgress)
);

router.get("/quizzes", asyncHandler(studentController.listQuizzes));
router.post(
  "/quizzes/:id/attempt",
  validate({ params: studentIdParamSchema, body: attemptQuizSchema }),
  asyncHandler(studentController.attemptQuiz)
);

router.get("/certificates", asyncHandler(studentController.listCertificates));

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
