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
  <Req extends Request>(handler: (req: Req, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    handler(req as Req, res).catch(next);
  };

const UPLOAD_ERRORS: Record<string, string> = {
  LIMIT_FILE_SIZE: "Each photo must be 5MB or smaller",
  LIMIT_FILE_COUNT: "You can upload up to 6 photos",
  LIMIT_UNEXPECTED_FILE: "You can upload up to 6 photos",
};

/** Raised by express.json() for malformed or oversized bodies. */
const isBodyError = (error: unknown): error is Error & { status: number } =>
  error instanceof Error && "type" in error && "status" in error && Number(error.status) < 500;

/** The one place where errors become responses, so routes only need to throw. */
export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);

  const send = (status: number, message: string) => res.status(status).json({ message });

  if (error instanceof ZodError) return send(400, error.issues[0]?.message ?? "Invalid request");
  if (error instanceof HttpError) return send(error.status, error.message);
  if (error instanceof multer.MulterError) return send(400, UPLOAD_ERRORS[error.code] ?? "Invalid upload");
  if (isBodyError(error)) return send(error.status, "Invalid request body");

  console.error(`[${req.method} ${req.path}]`, error);
  send(500, "Something went wrong. Please try again.");
}
