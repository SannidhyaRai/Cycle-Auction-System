import { Router } from "express";
import { authMiddleware, AuthRequest } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errors.js";
import { publishUnread } from "../services/live.js";
import { getNotifications, markAllRead, markRead } from "../services/notifications.js";
import { idSchema } from "../validation.js";

export const notificationRoutes = Router();
notificationRoutes.use(authMiddleware);

notificationRoutes.get("/", asyncHandler(async (req: AuthRequest, res) => {
  const notifications = await getNotifications(req.studentId);
  res.json({ notifications, unreadCount: notifications.filter(({ isRead }) => !isRead).length });
}));

notificationRoutes.patch("/:id/read", asyncHandler(async (req: AuthRequest, res) => {
  await markRead(req.studentId, idSchema.parse(req.params.id));
  publishUnread(req.studentId);
  res.json({ success: true });
}));

notificationRoutes.patch("/read-all", asyncHandler(async (req: AuthRequest, res) => {
  await markAllRead(req.studentId);
  publishUnread(req.studentId);
  res.json({ success: true });
}));
