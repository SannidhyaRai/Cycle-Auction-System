import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../env.js";
import { HttpError } from "./errors.js";

type Login = { studentId: string; role: string };

/** A request that passed authMiddleware, so it is known who sent it. */
export interface AuthRequest extends Request {
  studentId: string;
  userRole: string;
}

/** A request that passed optionalAuthMiddleware: visitors have no studentId. */
export interface VisitorRequest extends Request {
  studentId?: string;
}

export function generateToken(studentId: string, role: string = "student"): string {
  return jwt.sign({ studentId, role }, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): Login | null {
  try {
    return jwt.verify(token, JWT_SECRET) as Login;
  } catch {
    return null;
  }
}

function readLogin(req: Request): Login | null {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? verifyToken(header.substring(7)) : null;
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const login = readLogin(req);
  if (!login) throw new HttpError(401, "Please log in");

  Object.assign(req, { studentId: login.studentId, userRole: login.role });
  next();
}

/** For public routes that show a little more to logged-in users. */
export function optionalAuthMiddleware(req: Request, res: Response, next: NextFunction) {
  Object.assign(req, { studentId: readLogin(req)?.studentId });
  next();
}

/** Use after authMiddleware. */
export function adminMiddleware(req: Request, res: Response, next: NextFunction) {
  if ((req as AuthRequest).userRole !== "admin") throw new HttpError(403, "Admin access required");
  next();
}
