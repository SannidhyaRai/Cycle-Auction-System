import { NextFunction, Request, RequestHandler, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

/** Express 4 ignores rejected promises, so forward them to the error handler. */
export const asyncHandler =
  (handler: (req: any, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    handler(req, res, next).catch(next);
  };

export function errorHandler(error: any, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);

  if (error instanceof ZodError) {
    return res.status(400).json({ message: error.issues[0]?.message ?? "Invalid request" });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }

  if (error instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: "Each photo must be 5MB or smaller",
      LIMIT_FILE_COUNT: "You can upload up to 6 photos",
      LIMIT_UNEXPECTED_FILE: "You can upload up to 6 photos",
    };
    return res.status(400).json({ message: messages[error.code] ?? "Invalid upload" });
  }

  // Raised by express.json() for malformed or oversized bodies.
  if (typeof error?.type === "string" && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: "Invalid request body" });
  }

  console.error(`[${req.method} ${req.path}]`, error);
  res.status(500).json({ message: "Something went wrong. Please try again." });
}
