export class ApiError extends Error {
  constructor(status, message, errors = undefined) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}
