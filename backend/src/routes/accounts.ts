import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errors.js";
import { loginLimiters, registerLimiter } from "../middleware/security.js";
import { getProfile, logIn, register } from "../services/accounts.js";
import { getBidsBy, getListingsBy } from "../services/dashboards.js";
import { loginSchema, registerSchema } from "../validation.js";

/** Signing up, logging in, and a student's own pages. */
export const accountRoutes = Router();

accountRoutes.post("/register", registerLimiter, asyncHandler(async (req, res) => {
  const session = await register(registerSchema.parse(req.body));
  res.json({ success: true, message: "Registration successful", ...session });
}));

accountRoutes.post("/login", loginLimiters, asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  res.json({ success: true, message: "Login successful", ...(await logIn(email, password)) });
}));

accountRoutes.get("/profile", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  res.json({ user: await getProfile(req.studentId, req.userRole) });
}));

accountRoutes.get("/my-bids", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const bids = await getBidsBy(req.studentId);
  res.json({ bids, count: bids.length });
}));

accountRoutes.get("/my-listings", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const listings = await getListingsBy(req.studentId);
  res.json({ listings, count: listings.length });
}));
