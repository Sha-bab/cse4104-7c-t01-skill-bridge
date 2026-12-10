import { NextFunction, Request, RequestHandler, Response } from "express";

// Forwards errors from async handlers to the error middleware (safe on Express 4 and 5).
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };
