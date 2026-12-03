import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors";
import { AppError as LegacyAppError } from "../utils/AppError";
import { env } from "../config/env";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Route not found." } });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    });
  }
  if (err instanceof LegacyAppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: { code: "APP_ERROR", message: err.message, details: err.details },
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid input.", details: err.flatten().fieldErrors },
    });
  }
  if (err?.code === 11000) {
    return res.status(409).json({
      success: false,
      error: { code: "DUPLICATE", message: "Already exists.", details: err.keyValue },
    });
  }
  if (err?.name === "MulterError") {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      error: { code: tooLarge ? "FILE_TOO_LARGE" : "VALIDATION_ERROR", message: err.message },
    });
  }
  console.error(err);
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: env.NODE_ENV === "production" ? "Something went wrong." : String(err?.message ?? err),
    },
  });
}
