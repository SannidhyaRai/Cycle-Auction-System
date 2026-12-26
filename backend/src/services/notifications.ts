import { type Database, execute, pool, query } from "../db.js";
import { formatRupees } from "../format.js";

type NewNotification = {
  studentId: string;
  title: string;
  message: string;
  type: "AUCTION_ENDED_SELLER" | "AUCTION_WON" | "COMPLAINT_NEW" | "COMPLAINT_UPDATED" | "HANDED_OVER" | "OUTBID";
  auctionId?: number;
  complaintId?: number;
};

type NotificationRow = {
  notification_id: number;
  title: string;
  message: string;
  type: string;
  is_read: number;
  created_at: Date;
  auction_id: number | null;
  complaint_id: number | null;
};

const serializeNotification = (row: NotificationRow) => ({
  id: Number(row.notification_id),
  title: row.title,
  message: row.message,
  type: row.type,
  isRead: Boolean(row.is_read),
  createdAt: row.created_at,
  auctionId: row.auction_id ? Number(row.auction_id) : null,
  complaintId: row.complaint_id ? Number(row.complaint_id) : null,
});

/** Saves a notification. Call publishUnread afterwards (once committed) to show it live. */
export async function createNotification(db: Database, notification: NewNotification) {
  const { studentId, title, message, type, auctionId, complaintId } = notification;
  await execute(
    db,
    `INSERT INTO notifications (title, message, type, student_id, auction_id, complaint_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [title, message, type, studentId, auctionId ?? null, complaintId ?? null],
  );
}

/**
 * Finds a student's unread outbid notice for an auction. Callers then change it by its id:
 * updating by student and auction instead would lock a range of rows, and two auctions
 * notifying the same student at once could deadlock.
 */
async function findUnreadOutbid(db: Database, studentId: string, auctionId: number) {
  const [notice] = await query<{ id: number }>(
    db,
    `SELECT notification_id AS id FROM notifications
     WHERE student_id = ? AND auction_id = ? AND type = 'OUTBID' AND is_read = 0
     LIMIT 1`,
    [studentId, auctionId],
  );
  return notice?.id ?? null;
}

/** A bidding war keeps one up-to-date notice per auction instead of filling the list. */
export async function notifyOutbid(
  db: Database,
  { studentId, auctionId, title, amount }: { studentId: string; auctionId: number; title: string; amount: number },
) {
  const message = `${title} is now at ${formatRupees(amount)}. Bid again to get back in front.`;
  const existingId = await findUnreadOutbid(db, studentId, auctionId);

  if (existingId) {
    await execute(
      db,
      "UPDATE notifications SET message = ?, is_read = 0, created_at = CURRENT_TIMESTAMP WHERE notification_id = ?",
      [message, existingId],
    );
  } else {
    await createNotification(db, { studentId, auctionId, title: "You've been outbid", message, type: "OUTBID" });
  }
}

/** Once a student is back in front, "you've been outbid" is no longer true. */
export async function clearOutbid(db: Database, studentId: string, auctionId: number) {
  const id = await findUnreadOutbid(db, studentId, auctionId);
  if (id) await execute(db, "UPDATE notifications SET is_read = 1 WHERE notification_id = ?", [id]);
  return id !== null;
}

/**
 * Once an auction ends, "bid again" is no longer possible, so unread outbid notices say how
 * it ended instead. Returns the students whose notices changed.
 */
export async function settleOutbid(db: Database, auctionId: number, message: string) {
  const notices = await query<{ id: number; studentId: string }>(
    db,
    `SELECT notification_id AS id, student_id AS studentId FROM notifications
     WHERE auction_id = ? AND type = 'OUTBID' AND is_read = 0`,
    [auctionId],
  );

  for (const { id } of notices) {
    await execute(
      db,
      `UPDATE notifications
       SET title = 'Auction ended', message = ?, type = 'AUCTION_LOST', created_at = CURRENT_TIMESTAMP
       WHERE notification_id = ?`,
      [message, id],
    );
  }
  return notices.map((notice) => notice.studentId);
}

export async function getNotifications(studentId: string) {
  const rows = await query<NotificationRow>(
    pool,
    "SELECT * FROM notifications WHERE student_id = ? ORDER BY created_at DESC, notification_id DESC",
    [studentId],
  );
  return rows.map(serializeNotification);
}

export const markRead = (studentId: string, id: number) =>
  execute(pool, "UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND student_id = ?", [id, studentId]);

export const markAllRead = (studentId: string) =>
  execute(pool, "UPDATE notifications SET is_read = 1 WHERE student_id = ? AND is_read = 0", [studentId]);

/** What the navbar needs: how many are unread, and the newest of them. */
export async function getUnread(studentId: string) {
  const [row] = await query<NotificationRow & { unread_count: number }>(
    pool,
    `SELECT *, COUNT(*) OVER () AS unread_count
     FROM notifications
     WHERE student_id = ? AND is_read = 0
     ORDER BY created_at DESC, notification_id DESC
     LIMIT 1`,
    [studentId],
  );

  return {
    unreadCount: row ? Number(row.unread_count) : 0,
    latest: row ? serializeNotification(row) : null,
  };
}
