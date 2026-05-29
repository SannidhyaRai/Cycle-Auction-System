import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "cyclehub-secret-key-change-in-production";

export interface AuthRequest extends Request {
  studentId?: string;
  userRole?: string;
}

export function generateToken(studentId: string, role: string = "student"): string {
  return jwt.sign({ studentId, role }, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): { studentId: string; role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { studentId: string; role: string };
  } catch {
    return null;
  }
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.substring(7);
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  req.studentId = decoded.studentId;
  req.userRole = decoded.role;
  next();
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.userRole !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }

  next();
}