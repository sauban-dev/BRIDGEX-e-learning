import fs from "fs";
import { Course, Enrollment } from "../models/index.js";
import { ApiError } from "../utils/ApiError.js";
import {
  resolveSafeFilePath,
  streamVideoWithRange
} from "../services/storageService.js";

async function assertCourseMediaAccess(user, bucket, fileName) {
  const query =
    bucket === "notes"
      ? {
          $or: [
            { "notes.fileName": fileName },
            { "modules.lessons.pdfNote.fileName": fileName }
          ]
        }
      : { "modules.lessons.videoFile.fileName": fileName };

  const course = await Course.findOne(query).select("_id instructor status").lean();
  if (!course) {
    throw new ApiError(404, "Course material not found.");
  }

  if (user.role === "admin") {
    return course;
  }

  if (user.role === "instructor" && String(course.instructor) === String(user._id)) {
    return course;
  }

  if (user.role === "student") {
    const enrolled = await Enrollment.exists({
      student: user._id,
      course: course._id
    });
    if (enrolled) {
      return course;
    }
  }

  throw new ApiError(403, "You are not authorised to access this course material.");
}

export async function uploadThumbnail(req, res) {
  if (!req.file) {
    throw new ApiError(400, "Please select an image file (JPG, JPEG, PNG, or WebP).");
  }
  res.status(201).json({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url: `/api/media/thumbnails/${req.file.filename}`
  });
}

export async function uploadPdf(req, res) {
  if (!req.file) {
    throw new ApiError(400, "Please select a PDF file to upload.");
  }
  res.status(201).json({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url: `/api/media/notes/${req.file.filename}`
  });
}

export async function uploadVideo(req, res) {
  if (!req.file) {
    throw new ApiError(400, "Please select a video file (MP4, WebM, or MOV).");
  }
  res.status(201).json({
    fileName: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url: `/api/media/videos/${req.file.filename}`
  });
}

export async function serveThumbnail(req, res) {
  const filePath = resolveSafeFilePath("thumbnails", req.params.fileName);
  if (!filePath || !fs.existsSync(filePath)) {
    throw new ApiError(404, "Thumbnail not found.");
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.sendFile(filePath);
}

export async function serveProtectedPdf(req, res) {
  await assertCourseMediaAccess(req.user, "notes", req.params.fileName);
  const filePath = resolveSafeFilePath("notes", req.params.fileName);
  if (!filePath || !fs.existsSync(filePath)) {
    throw new ApiError(404, "PDF note not found.");
  }
  const download = req.query.download === "1" || req.query.download === "true";
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${req.params.fileName}"`
  );
  res.sendFile(filePath);
}

export async function serveProtectedVideo(req, res) {
  await assertCourseMediaAccess(req.user, "videos", req.params.fileName);
  const filePath = resolveSafeFilePath("videos", req.params.fileName);
  const ext = req.params.fileName.toLowerCase();
  const mime = ext.endsWith(".webm")
    ? "video/webm"
    : ext.endsWith(".mov")
      ? "video/quicktime"
      : "video/mp4";
  streamVideoWithRange(req, res, filePath, mime);
}
