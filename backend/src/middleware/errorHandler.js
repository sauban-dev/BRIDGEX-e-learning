import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";
import { logger } from "../utils/logger.js";

export function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let message = err.message || "Internal server error";
  let errors = err.errors;

  if (err instanceof ZodError) {
    status = 400;
    errors = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message
    }));
    message = errors[0]?.message || "Validation failed";
  } else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds the maximum allowed size."
        : err.message || "File upload error.";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request payload is too large.";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid identifier format.";
  } else if (err.name === "ValidationError") {
    status = 400;
    errors = Object.values(err.errors || {}).map((e) => ({
      path: e.path,
      message: e.message
    }));
    message = errors[0]?.message || "Validation failed";
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    message = `Duplicate ${field} already exists.`;
  } else if (!(err instanceof ApiError) && status >= 500) {
    logger.error({ err, path: req.originalUrl, method: req.method }, "Unhandled server error");
    if (process.env.NODE_ENV === "production") {
      message = "Internal server error";
    }
  }

  const body = { message };
  if (errors && errors.length) {
    body.errors = errors;
  }

  if (process.env.NODE_ENV !== "production" && status >= 500 && err.stack) {
    logger.debug({ stack: err.stack }, "Error stack");
  }

  res.status(status).json(body);
}
