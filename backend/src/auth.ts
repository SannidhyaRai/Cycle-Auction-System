import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "cyclehub-secret-key-change-in-production";

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: string;
}

export function generateToken(personId: number, role: string = "student"): string {
  return jwt.sign({ personId, role }, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): { personId: number; role: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { personId: number; role: string };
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

  req.userId = decoded.personId;
  req.userRole = decoded.role;
  next();
}