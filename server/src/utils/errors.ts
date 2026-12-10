export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, "VALIDATION_ERROR", message, details);
export const unauthenticated = (message = "Please log in.") =>
  new AppError(401, "UNAUTHENTICATED", message);
export const forbidden = (message = "You do not have access.") =>
  new AppError(403, "FORBIDDEN", message);
export const notVerified = () =>
  new AppError(403, "NOT_VERIFIED", "Your account is not verified yet.");
export const notFound = (message = "Not found.") => new AppError(404, "NOT_FOUND", message);
export const duplicate = (message = "Already exists.") => new AppError(409, "DUPLICATE", message);
export const invalidState = (message = "Action not allowed in the current state.") =>
  new AppError(422, "INVALID_STATE", message);
