import { Router } from "express";
import * as adminController from "../controllers/adminController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protect, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  adminCreateStudentSchema,
  adminUpdateCourseSchema,
  categoryBodySchema,
  certIdParamSchema,
  certificateStatusSchema,
  idParamSchema,
  listQuerySchema,
  moderateReviewSchema,
  rejectCourseSchema,
  toggleInstructorAccessSchema,
  toggleUserStatusSchema,
  updateAdminPasswordSchema,
  updateAdminProfileSchema,
  updateInquiryStatusSchema,
  updateSettingsSchema
} from "../validators/adminValidators.js";

const router = Router();

router.use(protect, requireRole("admin"));

router.get("/stats", asyncHandler(adminController.stats));
router.get("/analytics", asyncHandler(adminController.analytics));

router.get("/profile", asyncHandler(adminController.getProfile));
router.put(
  "/profile",
  validate({ body: updateAdminProfileSchema }),
  asyncHandler(adminController.updateProfile)
);
router.put(
  "/profile/password",
  validate({ body: updateAdminPasswordSchema }),
  asyncHandler(adminController.updatePassword)
);

router.get("/settings", asyncHandler(adminController.getSettings));
router.put(
  "/settings",
  validate({ body: updateSettingsSchema }),
  asyncHandler(adminController.updateSettings)
);

router.get(
  "/students",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listStudents)
);
router.post(
  "/students",
  validate({ body: adminCreateStudentSchema }),
  asyncHandler(adminController.createStudent)
);
router.delete(
  "/students/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.deleteStudent)
);

router.get(
  "/instructors",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listInstructors)
);
router.delete(
  "/instructors/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.deleteInstructor)
);

router.get(
  "/users/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.getUserDetail)
);
router.patch(
  "/users/:id/status",
  validate({ params: idParamSchema, body: toggleUserStatusSchema }),
  asyncHandler(adminController.toggleUserStatus)
);
router.patch(
  "/instructors/:id/access",
  validate({ params: idParamSchema, body: toggleInstructorAccessSchema }),
  asyncHandler(adminController.toggleInstructorAccess)
);

router.get(
  "/courses",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listCourses)
);
router.put(
  "/courses/:id",
  validate({ params: idParamSchema, body: adminUpdateCourseSchema }),
  asyncHandler(adminController.updateCourse)
);
router.delete(
  "/courses/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.deleteCourse)
);
router.post(
  "/courses/:id/approve",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.approveCourse)
);
router.post(
  "/courses/:id/reject",
  validate({ params: idParamSchema, body: rejectCourseSchema }),
  asyncHandler(adminController.rejectCourse)
);
router.post(
  "/courses/:id/publish",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.publishCourse)
);
router.post(
  "/courses/:id/unpublish",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.unpublishCourse)
);

router.get(
  "/categories",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listCategories)
);
router.post(
  "/categories",
  validate({ body: categoryBodySchema }),
  asyncHandler(adminController.createCategory)
);
router.put(
  "/categories/:id",
  validate({ params: idParamSchema, body: categoryBodySchema }),
  asyncHandler(adminController.updateCategory)
);
router.delete(
  "/categories/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.deleteCategory)
);

router.get(
  "/enrollments",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listEnrollments)
);

router.get(
  "/quizzes",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listQuizzes)
);
router.get(
  "/quizzes/:id/attempts",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.quizAttempts)
);

router.get(
  "/certificates",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listCertificates)
);
router.get(
  "/certificates/:certId/verify",
  validate({ params: certIdParamSchema }),
  asyncHandler(adminController.verifyCertificate)
);
router.patch(
  "/certificates/:certId/status",
  validate({ params: certIdParamSchema, body: certificateStatusSchema }),
  asyncHandler(adminController.updateCertificateStatus)
);

router.get(
  "/reviews",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listReviews)
);
router.get(
  "/reviews/:id/audit",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.reviewAudit)
);
router.patch(
  "/reviews/:id/moderate",
  validate({ params: idParamSchema, body: moderateReviewSchema }),
  asyncHandler(adminController.moderateReview)
);

router.get(
  "/inquiries",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listInquiries)
);
router.get(
  "/inquiries/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.getInquiryDetail)
);
router.patch(
  "/inquiries/:id",
  validate({ params: idParamSchema, body: updateInquiryStatusSchema }),
  asyncHandler(adminController.updateInquiryStatus)
);
router.delete(
  "/inquiries/:id",
  validate({ params: idParamSchema }),
  asyncHandler(adminController.deleteInquiry)
);

router.get(
  "/logs",
  validate({ query: listQuerySchema }),
  asyncHandler(adminController.listLogs)
);

export default router;
