import { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { z, ZodTypeAny } from "zod";

export const objectId = z.string().refine((v) => Types.ObjectId.isValid(v), "Invalid id");

// Validates body (replaced with parsed value) and query (parsed value in res.locals.query).
export const validate =
  (schemas: { body?: ZodTypeAny; query?: ZodTypeAny }) =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body);
      if (schemas.query) res.locals.query = schemas.query.parse(req.query);
      next();
    } catch (err) {
      next(err); // ZodError handled in errorHandler
    }
  };
