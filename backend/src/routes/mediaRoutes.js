import { Router } from "express";
import * as mediaController from "../controllers/mediaController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { protectMediaToken } from "../middleware/auth.js";

const router = Router();

router.get("/thumbnails/:fileName", asyncHandler(mediaController.serveThumbnail));
router.get(
  "/notes/:fileName",
  protectMediaToken,
  asyncHandler(mediaController.serveProtectedPdf)
);
router.get(
  "/videos/:fileName",
  protectMediaToken,
  asyncHandler(mediaController.serveProtectedVideo)
);

export default router;
