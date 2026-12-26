import { execute, query, transaction } from "../db.js";
import { cycleTitle, formatRupees, TitleFields } from "../format.js";
import { HttpError } from "../middleware/errors.js";
import { publishAuction, publishUnread } from "./live.js";
import { clearOutbid, notifyOutbid } from "./notifications.js";

const MIN_BID_INCREMENT = 100;
// A bid with less time than this left resets the timer to this, so nobody can win just by
// bidding in the last second. The auction page tells bidders about it (src/lib/cycles.ts).
const LATE_BID_WINDOW_MS = 2 * 60 * 1000;

type AuctionRow = TitleFields & {
  current_bid: string | null;
  min_bid: string | null;
  end_time: Date;
  ended_at: Date | null;
  owner_id: string;
};

/** Places a bid, or throws an HttpError explaining why it was refused. */
export async function placeBid(auctionId: number, studentId: string, amount: number) {
  const { outbidStudent, isBackInFront } = await transaction(async (connection) => {
    // FOR UPDATE makes other bids on this auction wait until this one is saved, so each bid
    // is checked against the real current price. Closing the auction takes the same lock.
    const [auction] = await query<AuctionRow>(
      connection,
      `SELECT a.current_bid, a.min_bid, a.end_time, a.ended_at, c.owner_id, c.title, c.brand, c.model
       FROM auction a
       JOIN cycle c ON c.cycle_id = a.cycle_id
       WHERE a.auction_id = ?
       FOR UPDATE OF a`,
      [auctionId],
    );
    const now = Date.now();

    if (!auction) throw new HttpError(404, "Auction not found");
    if (auction.owner_id === studentId) throw new HttpError(403, "You cannot bid on your own cycle");
    if (auction.ended_at || auction.end_time.getTime() <= now) {
      throw new HttpError(400, "This auction has already ended");
    }

    const minRequired = Math.ceil(Number(auction.current_bid ?? auction.min_bid ?? 0) + MIN_BID_INCREMENT);
    if (amount < minRequired) throw new HttpError(400, `Bid must be at least ${formatRupees(minRequired)}`);

    const [previous] = await query<{ bidder_id: string }>(
      connection,
      "SELECT bidder_id FROM bids WHERE auction_id = ? ORDER BY amount DESC, bid_id ASC LIMIT 1",
      [auctionId],
    );

    await execute(connection, "INSERT INTO bids (amount, bidder_id, auction_id) VALUES (?, ?, ?)", [
      amount,
      studentId,
      auctionId,
    ]);
    const endTime = new Date(Math.max(auction.end_time.getTime(), now + LATE_BID_WINDOW_MS));
    await execute(connection, "UPDATE auction SET current_bid = ?, end_time = ? WHERE auction_id = ?", [
      amount,
      endTime,
      auctionId,
    ]);

    const outbidStudent = previous && previous.bidder_id !== studentId ? previous.bidder_id : null;
    if (outbidStudent) {
      await notifyOutbid(connection, { studentId: outbidStudent, auctionId, title: cycleTitle(auction), amount });
    }
    return { outbidStudent, isBackInFront: await clearOutbid(connection, studentId, auctionId) };
  });

  // Only now is the bid saved, so only now may others hear about it.
  publishAuction(auctionId);
  if (outbidStudent) publishUnread(outbidStudent);
  if (isBackInFront) publishUnread(studentId);
}
