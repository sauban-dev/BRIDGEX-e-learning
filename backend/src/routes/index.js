import { Router } from "express";
import { getDbState } from "../config/db.js";
import authRoutes from "./authRoutes.js";
import publicRoutes from "./publicRoutes.js";
import adminRoutes from "./adminRoutes.js";
import instructorRoutes from "./instructorRoutes.js";
import studentRoutes from "./studentRoutes.js";
import mediaRoutes from "./mediaRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  const db = getDbState();
  const status = db === "connected" ? "ok" : "degraded";
  res.status(db === "connected" ? 200 : 503).json({
    status,
    db,
    uptime: Math.round(process.uptime())
  });
});

router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/instructor", instructorRoutes);
router.use("/student", studentRoutes);
router.use("/media", mediaRoutes);
router.use("/", publicRoutes);

export default router;
