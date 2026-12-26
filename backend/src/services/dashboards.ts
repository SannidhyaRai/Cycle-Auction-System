import { pool, query } from "../db.js";
import { cycleTitle, TitleFields } from "../format.js";

type Timing = { end_time: Date; ended_at: Date | null };

const hasEnded = ({ end_time, ended_at }: Timing) => ended_at !== null || end_time.getTime() <= Date.now();

/** Everything on the My Bids page. */
export async function getBidsBy(studentId: string) {
  type Row = TitleFields & Timing & {
    bid_id: number;
    amount: string;
    bid_time: Date;
    auction_id: number;
    current_bid: string;
    winner_id: string | null;
    handed_over_at: Date | null;
    sellerName: string;
  };
  const rows = await query<Row>(
    pool,
    `SELECT b.bid_id, b.amount, b.bid_time, a.auction_id, a.current_bid, a.end_time, a.ended_at,
            a.winner_id, a.handed_over_at, c.title, c.brand, c.model, seller.name AS sellerName
     FROM bids b
     JOIN auction a ON a.auction_id = b.auction_id
     JOIN cycle c ON c.cycle_id = a.cycle_id
     JOIN student seller ON seller.student_id = c.owner_id
     WHERE b.bidder_id = ?
     ORDER BY b.bid_time DESC, b.bid_id DESC`,
    [studentId],
  );

  return rows.map((row) => ({
    bidId: row.bid_id,
    amount: Number(row.amount),
    bidTime: row.bid_time,
    auctionId: row.auction_id,
    currentBid: Number(row.current_bid),
    endTime: row.end_time,
    cycleTitle: cycleTitle(row),
    sellerName: row.sellerName,
    isWinning: Number(row.amount) === Number(row.current_bid),
    hasEnded: hasEnded(row),
    isWinner: row.winner_id === studentId,
    handedOver: row.handed_over_at !== null,
  }));
}

/** Everything on the My Listings page. */
export async function getListingsBy(studentId: string) {
  type Row = TitleFields & {
    cycle_id: number;
    cycle_condition: string | null;
    model_year: number | null;
    colour: string | null;
    description: string | null;
    // Null when the cycle was never put up for auction.
    auction_id: number | null;
    current_bid: string | null;
    min_bid: string | null;
    end_time: Date | null;
    ended_at: Date | null;
    handed_over_at: Date | null;
    winnerName: string | null;
    bidCount: number;
  };
  const rows = await query<Row>(
    pool,
    `SELECT c.cycle_id, c.title, c.brand, c.model, c.cycle_condition, c.model_year, c.colour, c.description,
            a.auction_id, a.current_bid, a.min_bid, a.end_time, a.ended_at, a.handed_over_at,
            winner.name AS winnerName,
            (SELECT COUNT(*) FROM bids b WHERE b.auction_id = a.auction_id) AS bidCount
     FROM cycle c
     LEFT JOIN auction a ON a.cycle_id = c.cycle_id
     LEFT JOIN student winner ON winner.student_id = a.winner_id
     WHERE c.owner_id = ?
     ORDER BY a.start_time DESC, a.auction_id DESC`,
    [studentId],
  );

  return rows.map((row) => ({
    cycleId: row.cycle_id,
    title: cycleTitle(row),
    year: row.model_year,
    condition: row.cycle_condition,
    colour: row.colour,
    description: row.description,
    auctionId: row.auction_id,
    currentBid: Number(row.current_bid ?? 0),
    minBid: Number(row.min_bid ?? 0),
    endTime: row.end_time,
    bidCount: row.bidCount,
    hasAuction: row.auction_id !== null,
    hasEnded: row.end_time !== null && hasEnded({ end_time: row.end_time, ended_at: row.ended_at }),
    winnerName: row.winnerName,
    handedOver: row.handed_over_at !== null,
  }));
}

/** Every auction, for the admin panel. */
export async function getAdminAuctions() {
  type Row = TitleFields & Timing & {
    auction_id: number;
    current_bid: string | null;
    min_bid: string | null;
    sellerName: string;
    bidCount: number;
    complaintCount: number;
    topAmount: string | null;
    topBidderId: string | null;
    topBidderName: string | null;
  };
  const rows = await query<Row>(
    pool,
    `SELECT a.auction_id, a.current_bid, a.min_bid, a.end_time, a.ended_at,
            c.title, c.brand, c.model, seller.name AS sellerName,
            (SELECT COUNT(*) FROM bids b WHERE b.auction_id = a.auction_id) AS bidCount,
            (SELECT COUNT(*) FROM complaints cmp WHERE cmp.auction_id = a.auction_id) AS complaintCount,
            top.amount AS topAmount, bidder.student_id AS topBidderId, bidder.name AS topBidderName
     FROM auction a
     JOIN cycle c ON c.cycle_id = a.cycle_id
     JOIN student seller ON seller.student_id = c.owner_id
     LEFT JOIN bids top ON top.bid_id = (
       SELECT b.bid_id FROM bids b WHERE b.auction_id = a.auction_id ORDER BY b.amount DESC, b.bid_id ASC LIMIT 1
     )
     LEFT JOIN student bidder ON bidder.student_id = top.bidder_id
     ORDER BY a.end_time ASC, a.auction_id ASC`,
  );

  return rows.map((row) => ({
    id: row.auction_id,
    title: cycleTitle(row),
    seller: row.sellerName,
    currentBid: Number(row.current_bid ?? row.min_bid ?? 0),
    minBid: Number(row.min_bid ?? 0),
    endTime: row.end_time,
    ended: hasEnded(row),
    endedAt: row.ended_at,
    bids: row.bidCount,
    complaintCount: row.complaintCount,
    highestBidder: row.topBidderId
      ? { id: row.topBidderId, name: row.topBidderName, amount: Number(row.topAmount) }
      : null,
  }));
}
