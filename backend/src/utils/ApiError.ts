/** Application error with HTTP status code and optional field errors. */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly errors?: Array<{ field?: string; message: string }>;

  constructor(
    statusCode: number,
    message: string,
    errors?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message = 'Bad request', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(400, message, errors);
  }

  static unauthorized(message = 'Unauthorized', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(401, message, errors);
  }

  static forbidden(message = 'Forbidden', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(403, message, errors);
  }

  static notFound(message = 'Resource not found', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(404, message, errors);
  }

  static conflict(message = 'Conflict', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(409, message, errors);
  }

  static internal(message = 'Internal server error', errors?: Array<{ field?: string; message: string }>) {
    return new ApiError(500, message, errors);
  }
}
