import { Router } from "express";
import { adminMiddleware, authMiddleware, AuthRequest } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errors.js";
import { closeAuction } from "../services/auctionCloser.js";
import { listComplaints, updateComplaint } from "../services/complaints.js";
import { getAdminAuctions } from "../services/dashboards.js";
import { complaintUpdateSchema, idSchema } from "../validation.js";

/** Every route here needs an admin login. */
export const adminRoutes = Router();
adminRoutes.use(authMiddleware, adminMiddleware);

adminRoutes.get("/auctions", asyncHandler(async (req, res) => {
  res.json({ auctions: await getAdminAuctions() });
}));

adminRoutes.post("/auctions/:id/end", asyncHandler(async (req: AuthRequest, res) => {
  const id = idSchema.parse(req.params.id);
  const closed = await closeAuction(id, req.studentId);
  res.json({ success: true, message: "Auction ended successfully", auction: { id, ...closed } });
}));

adminRoutes.get("/complaints", asyncHandler(async (req, res) => {
  res.json({ complaints: await listComplaints() });
}));

adminRoutes.patch("/complaints/:id", asyncHandler(async (req: AuthRequest, res) => {
  const { status, adminResponse } = complaintUpdateSchema.parse(req.body);
  await updateComplaint(idSchema.parse(req.params.id), req.studentId, status, adminResponse);
  res.json({ success: true, message: "Complaint updated successfully" });
}));
