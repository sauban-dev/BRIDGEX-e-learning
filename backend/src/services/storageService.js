import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/ApiError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(__dirname, "../../uploads");

const DIRS = {
  thumbnails: path.join(UPLOADS_ROOT, "thumbnails"),
  notes: path.join(UPLOADS_ROOT, "notes"),
  videos: path.join(UPLOADS_ROOT, "videos")
};

for (const dir of Object.values(DIRS)) {
  fs.mkdirSync(dir, { recursive: true });
}

const IMAGE_EXTS = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

const PDF_EXTS = {
  "application/pdf": ".pdf"
};

const VIDEO_EXTS = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov"
};

function makeStorage(bucket, mimeMap) {
  return multer.diskStorage({
    destination(_req, _file, cb) {
      fs.mkdirSync(DIRS[bucket], { recursive: true });
      cb(null, DIRS[bucket]);
    },
    filename(_req, file, cb) {
      const ext = mimeMap[file.mimetype] || path.extname(file.originalname || "").toLowerCase();
      const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      cb(null, safeName);
    }
  });
}

export const uploadThumbnailMiddleware = multer({
  storage: makeStorage("thumbnails", IMAGE_EXTS),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!IMAGE_EXTS[file.mimetype]) {
      return cb(new ApiError(400, "Only JPG, JPEG, PNG, and WebP images are allowed."));
    }
    return cb(null, true);
  }
}).single("file");

export const uploadPdfMiddleware = multer({
  storage: makeStorage("notes", PDF_EXTS),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (file.mimetype !== "application/pdf" && ext !== ".pdf") {
      return cb(new ApiError(400, "Only PDF files are allowed (max 20 MB)."));
    }
    return cb(null, true);
  }
}).single("file");

export const uploadVideoMiddleware = multer({
  storage: makeStorage("videos", VIDEO_EXTS),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!VIDEO_EXTS[file.mimetype] && ![".mp4", ".webm", ".mov"].includes(ext)) {
      return cb(new ApiError(400, "Only MP4, WebM, and MOV video files are allowed (max 200 MB)."));
    }
    return cb(null, true);
  }
}).single("file");

export function resolveSafeFilePath(bucket, fileName) {
  if (!DIRS[bucket] || !fileName) return null;
  const clean = path.basename(fileName);
  if (!/^[A-Za-z0-9._-]+$/.test(clean)) return null;
  const full = path.resolve(DIRS[bucket], clean);
  if (!full.startsWith(DIRS[bucket])) return null;
  return full;
}

export function deleteStoredFile(bucket, fileName) {
  const full = resolveSafeFilePath(bucket, fileName);
  if (full && fs.existsSync(full)) {
    try {
      fs.unlinkSync(full);
    } catch {
      // Ignore best-effort cleanup failure.
    }
  }
}

export function streamVideoWithRange(req, res, filePath, mimeType = "video/mp4") {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new ApiError(404, "Video file not found.");
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = Number.parseInt(parts[0], 10);
    const end = parts[1] ? Number.parseInt(parts[1], 10) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416).setHeader("Content-Range", `bytes */${fileSize}`).end();
      return;
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": mimeType
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Length": fileSize,
    "Accept-Ranges": "bytes",
    "Content-Type": mimeType
  });
  fs.createReadStream(filePath).pipe(res);
}
