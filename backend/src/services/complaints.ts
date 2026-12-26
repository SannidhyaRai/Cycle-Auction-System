import { execute, pool, query } from "../db.js";
import { cycleTitle, TitleFields } from "../format.js";
import { HttpError } from "../middleware/errors.js";
import { publishUnread } from "./live.js";
import { createNotification } from "./notifications.js";

type ComplaintStatus = "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED";

/** Saves a complaint and tells every admin. Returns its id. */
export async function fileComplaint(auctionId: number, studentId: string, description: string) {
  const auctions = await query(pool, "SELECT 1 FROM auction WHERE auction_id = ?", [auctionId]);
  if (auctions.length === 0) throw new HttpError(404, "Auction not found");

  const { insertId: complaintId } = await execute(
    pool,
    "INSERT INTO complaints (description, status, auction_id, student_id) VALUES (?, 'OPEN', ?, ?)",
    [description, auctionId, studentId],
  );

  const admins = await query<{ id: string }>(pool, "SELECT student_id AS id FROM student WHERE is_admin = 1");
  for (const admin of admins) {
    await createNotification(pool, {
      studentId: admin.id,
      title: "New complaint filed",
      message: description,
      type: "COMPLAINT_NEW",
      auctionId,
      complaintId,
    });
    publishUnread(admin.id);
  }
  return complaintId;
}

/** Every complaint, with open ones first. */
export async function listComplaints() {
  type Row = TitleFields & {
    complaint_id: number;
    description: string;
    status: ComplaintStatus;
    admin_response: string | null;
    resolved_at: Date | null;
    auction_id: number;
    reporterName: string;
    reporterEmail: string | null;
    resolvedByName: string | null;
  };
  const rows = await query<Row>(
    pool,
    `SELECT cmp.complaint_id, cmp.description, cmp.status, cmp.admin_response, cmp.resolved_at, cmp.auction_id,
            reporter.name AS reporterName, reporter.email AS reporterEmail, resolver.name AS resolvedByName,
            c.title, c.brand, c.model
     FROM complaints cmp
     JOIN student reporter ON reporter.student_id = cmp.student_id
     JOIN auction a ON a.auction_id = cmp.auction_id
     JOIN cycle c ON c.cycle_id = a.cycle_id
     LEFT JOIN student resolver ON resolver.student_id = cmp.resolved_by
     ORDER BY FIELD(cmp.status, 'OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'), cmp.complaint_id DESC`,
  );

  return rows.map((row) => ({
    id: row.complaint_id,
    description: row.description,
    status: row.status,
    adminResponse: row.admin_response ?? "",
    resolvedAt: row.resolved_at,
    auctionId: row.auction_id,
    auctionTitle: cycleTitle(row),
    reporter: row.reporterName,
    reporterEmail: row.reporterEmail ?? "",
    resolvedBy: row.resolvedByName,
  }));
}

/** Saves an admin's decision and tells the student who complained. */
export async function updateComplaint(
  complaintId: number,
  adminId: string,
  status: ComplaintStatus,
  adminResponse: string | null,
) {
  const isClosed = status === "RESOLVED" || status === "DISMISSED";
  if (isClosed && !adminResponse) {
    throw new HttpError(400, "Admin response is required when closing a complaint");
  }

  const [complaint] = await query<TitleFields & { student_id: string; auction_id: number }>(
    pool,
    `SELECT cmp.student_id, cmp.auction_id, c.title, c.brand, c.model
     FROM complaints cmp
     JOIN auction a ON a.auction_id = cmp.auction_id
     JOIN cycle c ON c.cycle_id = a.cycle_id
     WHERE cmp.complaint_id = ?`,
    [complaintId],
  );
  if (!complaint) throw new HttpError(404, "Complaint not found");

  await execute(
    pool,
    `UPDATE complaints
     SET status = ?, admin_response = ?, resolved_at = ?, resolved_by = ?
     WHERE complaint_id = ?`,
    [status, adminResponse, isClosed ? new Date() : null, isClosed ? adminId : null, complaintId],
  );

  const news = `Your complaint for ${cycleTitle(complaint)} is now ${status.replace("_", " ")}.`;
  await createNotification(pool, {
    studentId: complaint.student_id,
    title: "Complaint updated",
    message: adminResponse ? `${news} Admin response: ${adminResponse}` : news,
    type: "COMPLAINT_UPDATED",
    auctionId: complaint.auction_id,
    complaintId,
  });
  publishUnread(complaint.student_id);
}
