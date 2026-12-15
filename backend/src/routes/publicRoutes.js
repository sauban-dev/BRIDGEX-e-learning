import { Router } from "express";
import * as publicController from "../controllers/publicController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { checkMaintenance } from "../middleware/maintenance.js";
import { publicWriteLimiter } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import {
  coursesQuerySchema,
  createInquirySchema,
  createLeadSchema
} from "../validators/publicValidators.js";

const router = Router();

router.use(checkMaintenance);

router.get("/categories", asyncHandler(publicController.listCategories));

router.get(
  "/courses",
  validate({ query: coursesQuerySchema }),
  asyncHandler(publicController.listCourses)
);

router.post(
  "/inquiries",
  publicWriteLimiter,
  validate({ body: createInquirySchema }),
  asyncHandler(publicController.createInquiry)
);

router.post(
  "/leads",
  publicWriteLimiter,
  validate({ body: createLeadSchema }),
  asyncHandler(publicController.createLead)
);

export default router;
