import { pool } from "./db.js";
import { HttpError } from "./errors.js";
import { cycleTitle } from "./format.js";
import { publishUnread } from "./live.js";
import { createNotification } from "./notifications.js";

type HandoverRow = {
  title: string | null;
  brand: string | null;
  model: string | null;
  winner_id: string;
  handed_over_at: Date | null;
  otherId: string;
  otherName: string;
  otherEmail: string | null;
  otherPhone: string | null;
};

/**
 * Finds a sold cycle and the other person involved. The query itself only matches the
 * auction's winner and seller, so nobody else can ever be given contact details.
 */
async function findHandover(auctionId: number, studentId: string) {
  const [rows] = await pool.query(
    `SELECT c.title, c.brand, c.model, a.winner_id, a.handed_over_at,
            other.student_id AS otherId, other.name AS otherName,
            other.email AS otherEmail, other.contact_number AS otherPhone
     FROM auction a
     JOIN cycle c ON c.cycle_id = a.cycle_id
     JOIN student other ON other.student_id = IF(a.winner_id = ?, c.owner_id, a.winner_id)
     WHERE a.auction_id = ? AND a.ended_at IS NOT NULL AND ? IN (a.winner_id, c.owner_id)`,
    [studentId, auctionId, studentId],
  );
  const row = (rows as HandoverRow[])[0];
  if (!row) throw new HttpError(403, "Only the winner and the seller can see this");
  return row;
}

/** What the winner and seller need to meet: each other's contact details. */
export async function getHandover(auctionId: number, studentId: string) {
  const row = await findHandover(auctionId, studentId);

  return {
    role: row.winner_id === studentId ? "buyer" : "seller",
    contact: { name: row.otherName, email: row.otherEmail, phone: row.otherPhone },
    handedOverAt: row.handed_over_at,
  };
}

/** Either of them can mark the cycle as handed over. The other is told, in case it is wrong. */
export async function markHandedOver(auctionId: number, studentId: string) {
  const handover = await findHandover(auctionId, studentId);

  const [result] = await pool.query(
    "UPDATE auction SET handed_over_at = ? WHERE auction_id = ? AND handed_over_at IS NULL",
    [new Date(), auctionId],
  );

  // If both press the button at once, only the first counts.
  if ((result as { affectedRows: number }).affectedRows === 1) {
    const by = handover.winner_id === studentId ? "The buyer" : "The seller";
    await createNotification(pool, {
      studentId: handover.otherId,
      auctionId,
      title: "Cycle handed over",
      message: `${by} marked ${cycleTitle(handover)} as handed over. If that's wrong, report it on the auction page.`,
      type: "HANDED_OVER",
    });
    publishUnread(handover.otherId);
  }

  return getHandover(auctionId, studentId);
}
