import { Router } from "express";
import { authMiddleware, AuthRequest, optionalAuthMiddleware, VisitorRequest } from "../middleware/auth.js";
import { asyncHandler, HttpError } from "../middleware/errors.js";
import { MAX_PHOTOS, upload } from "../middleware/uploads.js";
import { getAuctionDetail, getStats, listAuctions } from "../services/auctions.js";
import { placeBid } from "../services/bidding.js";
import { fileComplaint } from "../services/complaints.js";
import { getHandover, markHandedOver } from "../services/handover.js";
import { createListing } from "../services/listings.js";
import { bidSchema, complaintSchema, idSchema, listingSchema } from "../validation.js";

export const auctionRoutes = Router();

auctionRoutes.get("/stats", asyncHandler(async (req, res) => {
  res.json(await getStats());
}));

auctionRoutes.get("/auctions", asyncHandler(async (req, res) => {
  res.json({ auctions: await listAuctions() });
}));

auctionRoutes.get("/auctions/:id", optionalAuthMiddleware, asyncHandler(async (req: VisitorRequest, res) => {
  const detail = await getAuctionDetail(idSchema.parse(req.params.id));
  if (!detail) throw new HttpError(404, "Auction not found");

  // Tell sellers and winners who they are without revealing anyone's roll number.
  const { ownerId, winnerId, auction, ...rest } = detail;
  const { studentId } = req;
  const isOwner = studentId === ownerId;
  const isWinner = studentId !== undefined && studentId === winnerId;
  res.json({ ...rest, auction: { ...auction, isOwner, isWinner } });
}));

auctionRoutes.post("/auctions/:id/bids", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const auctionId = idSchema.parse(req.params.id);
  const { amount } = bidSchema.parse(req.body);

  await placeBid(auctionId, req.studentId, amount);
  res.json({ success: true, currentBid: amount });
}));

auctionRoutes.post("/auctions/:id/complaints", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const auctionId = idSchema.parse(req.params.id);
  const { description } = complaintSchema.parse(req.body);

  const complaintId = await fileComplaint(auctionId, req.studentId, description);
  res.status(201).json({ success: true, complaintId, message: "Complaint submitted successfully" });
}));

auctionRoutes.get("/auctions/:id/handover", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  res.json(await getHandover(idSchema.parse(req.params.id), req.studentId));
}));

auctionRoutes.post("/auctions/:id/handover", authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  res.json(await markHandedOver(idSchema.parse(req.params.id), req.studentId));
}));

const photos = upload.array("photos", MAX_PHOTOS);

auctionRoutes.post("/list-cycle", authMiddleware, photos, asyncHandler(async (req: AuthRequest, res) => {
  const listing = listingSchema.parse(req.body);
  const files = (req.files ?? []) as Express.Multer.File[];
  if (files.length === 0) throw new HttpError(400, "At least one photo required");

  const ids = await createListing(req.studentId, listing, files);
  res.json({ success: true, ...ids, message: "Listing published successfully" });
}));
