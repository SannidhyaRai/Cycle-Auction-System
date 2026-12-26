import { pool } from "./db.js";
import { HttpError } from "./errors.js";
import { cycleTitle, formatRupees } from "./format.js";
import { publishAuction, publishUnread } from "./live.js";
import { createNotification, settleOutbid } from "./notifications.js";

const MAX_WAIT_MS = 60_000;

type Winner = { id: string; name: string; amount: number };

/**
 * Ends one auction: picks the winner and notifies the seller and winner.
 *
 * With `adminId`, a running auction is ended early. Without it, the auction is
 * only closed if its time is up. Returns null if there was nothing to close.
 *
 * The auction row stays locked throughout. Bids lock the same row, so no bid can
 * arrive while the winner is being picked, and no auction can be closed twice.
 */
export async function closeAuction(auctionId: number, adminId?: string) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [auctionRows] = await connection.query(
      `SELECT a.end_time, a.ended_at, a.current_bid, a.min_bid, c.owner_id, c.title, c.brand, c.model
       FROM auction a
       JOIN cycle c ON c.cycle_id = a.cycle_id
       WHERE a.auction_id = ?
       FOR UPDATE OF a`,
      [auctionId],
    );
    const auction = (auctionRows as any[])[0];
    if (!auction) throw new HttpError(404, "Auction not found");

    const now = new Date();
    const timeIsUp = auction.end_time.getTime() <= now.getTime();

    if (adminId && (auction.ended_at || timeIsUp)) {
      throw new HttpError(400, "Auction has already ended");
    }
    if (!adminId && (auction.ended_at || !timeIsUp)) {
      await connection.rollback();
      return null;
    }

    const [bidRows] = await connection.query(
      `SELECT s.student_id AS id, s.name, b.amount
       FROM bids b
       JOIN student s ON s.student_id = b.bidder_id
       WHERE b.auction_id = ?
       ORDER BY b.amount DESC, b.bid_id ASC
       LIMIT 1`,
      [auctionId],
    );
    const topBid = (bidRows as any[])[0];
    const winner: Winner | null = topBid ? { ...topBid, amount: Number(topBid.amount) } : null;

    const endedAt: Date = adminId ? now : auction.end_time;
    await connection.query(
      "UPDATE auction SET end_time = ?, ended_at = ?, ended_by = ?, winner_id = ? WHERE auction_id = ?",
      [endedAt, endedAt, adminId ?? null, winner?.id ?? null, auctionId],
    );

    const title = cycleTitle(auction);
    const price = winner ? formatRupees(winner.amount) : "";
    await createNotification(connection, {
      studentId: auction.owner_id,
      auctionId,
      title: "Auction ended",
      message: winner
        ? `${title} ended at ${price}. Winner: ${winner.name}. Open the auction for their contact details.`
        : `${title} ended with no bids.`,
      type: "AUCTION_ENDED_SELLER",
    });
    if (winner) {
      await createNotification(connection, {
        studentId: winner.id,
        auctionId,
        title: "You won an auction",
        message: `You won ${title} with a bid of ${price}. Open the auction for the seller's contact details. Pay in person when you collect the cycle.`,
        type: "AUCTION_WON",
      });
    }
    const outbid = await settleOutbid(connection, auctionId, `${title} ended at ${price}. Another student won.`);

    await connection.commit();
    publishAuction(auctionId);
    [auction.owner_id, ...(winner ? [winner.id] : []), ...outbid].forEach(publishUnread);
    return { endedAt, winner, finalBid: Number(auction.current_bid ?? auction.min_bid ?? 0) };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function closeExpiredAuctions() {
  const [rows] = await pool.query(
    "SELECT auction_id FROM auction WHERE ended_at IS NULL AND end_time <= ? ORDER BY end_time",
    [new Date()],
  );

  for (const { auction_id: auctionId } of rows as any[]) {
    try {
      if (await closeAuction(auctionId)) console.log(`[AUCTION CLOSER] Closed auction ${auctionId}`);
    } catch (error) {
      // One bad auction must not stop the others from closing.
      console.error(`[AUCTION CLOSER] Could not close auction ${auctionId}:`, error);
    }
  }
}

/** Time until the next auction is due to end, so it can be closed on the dot. */
async function timeUntilNextEnd() {
  const [rows] = await pool.query("SELECT MIN(end_time) AS next FROM auction WHERE ended_at IS NULL");
  const next: Date | null = (rows as any[])[0].next;
  const wait = next ? next.getTime() - Date.now() + 100 : MAX_WAIT_MS;

  // Already due means closing it just failed, so do not retry in a tight loop.
  return wait > 0 ? Math.min(wait, MAX_WAIT_MS) : MAX_WAIT_MS;
}

/** Closes auctions as they end. Each run schedules the next, so runs never overlap. */
export async function startAuctionCloser() {
  let wait = MAX_WAIT_MS;
  try {
    await closeExpiredAuctions();
    wait = await timeUntilNextEnd();
  } catch (error) {
    console.error("[AUCTION CLOSER] Check failed, will retry:", error);
  }
  setTimeout(startAuctionCloser, wait);
}
