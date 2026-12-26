import { pool, query } from "../db.js";
import { PORT } from "../env.js";
import { cycleTitle, TitleFields } from "../format.js";

const PUBLIC_BACKEND_URL = (process.env.PUBLIC_BACKEND_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
const DEFAULT_PHOTO = "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type AuctionRow = TitleFields & {
  auction_id: number;
  end_time: Date;
  ended_at: Date | null;
  current_bid: string | null;
  min_bid: string | null;
  winner_id: string | null;
  cycle_id: number;
  owner_id: string;
  category: string | null;
  cycle_condition: string | null;
  model_year: number | null;
  colour: string | null;
  gear_count: string | null;
  brake_type: string | null;
  frame_size: string | null;
  weight: string | null;
  description: string | null;
  sellerName: string;
  winnerName: string | null;
  bidCount: number;
  photo: string | null;
};

const SELECT_AUCTIONS = `
  SELECT a.auction_id, a.end_time, a.ended_at, a.current_bid, a.min_bid, a.winner_id,
         c.cycle_id, c.owner_id, c.title, c.brand, c.model, c.category, c.cycle_condition, c.model_year,
         c.colour, c.gear_count, c.brake_type, c.frame_size, c.weight, c.description,
         seller.name AS sellerName, winner.name AS winnerName,
         (SELECT COUNT(*) FROM bids b WHERE b.auction_id = a.auction_id) AS bidCount,
         (SELECT p.photo_url FROM cycle_photos p WHERE p.cycle_id = c.cycle_id ORDER BY p.photo_id LIMIT 1) AS photo
  FROM auction a
  JOIN cycle c ON c.cycle_id = a.cycle_id
  JOIN student seller ON seller.student_id = c.owner_id
  LEFT JOIN student winner ON winner.student_id = a.winner_id`;

function toPhotoUrl(photo: string) {
  if (/^https?:\/\//i.test(photo)) return photo;
  return `${PUBLIC_BACKEND_URL}/uploads/${photo.replace(/^\/?uploads\//, "")}`;
}

function serializeAuction(row: AuctionRow) {
  const remainingMs = Math.max(0, row.end_time.getTime() - Date.now());
  const ended = remainingMs === 0 || row.ended_at !== null;

  return {
    id: String(row.auction_id),
    cycleId: row.cycle_id,
    title: cycleTitle(row),
    brand: row.brand ?? "Unknown Brand",
    year: row.model_year,
    category: row.category ?? "Unknown category",
    condition: row.cycle_condition,
    seller: row.sellerName,
    sellerInitial: row.sellerName.trim().charAt(0).toUpperCase(),
    winnerName: row.winnerName,
    endTime: row.end_time,
    timeLeft: `${Math.floor(remainingMs / HOUR)}h ${Math.floor((remainingMs % HOUR) / MINUTE)}m`,
    currentBid: Number(row.current_bid ?? row.min_bid ?? 0),
    baseBid: Number(row.min_bid ?? 0),
    bids: row.bidCount,
    description: row.description ?? "No description available.",
    endingSoon: !ended && remainingMs < HOUR,
    ended,
    endedAt: row.ended_at,
    image: row.photo ? toPhotoUrl(row.photo) : DEFAULT_PHOTO,
    specs: {
      frame: row.frame_size ?? "Standard",
      gears: row.gear_count ?? "Unknown",
      brakes: row.brake_type ?? "Unknown",
      wheel: row.frame_size ?? "Standard",
      weight: row.weight ? `${row.weight} kg` : null,
      colour: row.colour ?? "Unknown",
    },
  };
}

function formatTimeAgo(date: Date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / MINUTE);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ago` : `${minutes}m ago`;
}

export async function listAuctions() {
  return (await query<AuctionRow>(pool, `${SELECT_AUCTIONS} ORDER BY a.auction_id`)).map(serializeAuction);
}

/** Everything the auction page shows, or null if there is no such auction. */
export async function getAuctionDetail(auctionId: number) {
  const [row] = await query<AuctionRow>(pool, `${SELECT_AUCTIONS} WHERE a.auction_id = ?`, [auctionId]);
  if (!row) return null;

  const [photos, bids] = await Promise.all([
    query<{ photo_url: string }>(
      pool,
      "SELECT photo_url FROM cycle_photos WHERE cycle_id = ? ORDER BY photo_id",
      [row.cycle_id],
    ),
    query<{ amount: string; bid_time: Date; bidderName: string }>(
      pool,
      `SELECT b.amount, b.bid_time, s.name AS bidderName
       FROM bids b
       JOIN student s ON s.student_id = b.bidder_id
       WHERE b.auction_id = ?
       ORDER BY b.bid_id DESC
       LIMIT 5`,
      [auctionId],
    ),
  ]);

  return {
    auction: { ...serializeAuction(row), photos: photos.map((photo) => toPhotoUrl(photo.photo_url)) },
    bidders: bids.map((bid) => ({
      name: bid.bidderName,
      amount: Number(bid.amount),
      time: formatTimeAgo(bid.bid_time),
    })),
    serverTime: new Date(),
    ownerId: row.owner_id,
    winnerId: row.winner_id,
  };
}

/** The real totals shown on the homepage. */
export async function getStats() {
  const [totals] = await query<Record<"students" | "liveAuctions" | "auctionsWon" | "winningBidsTotal", string | number>>(
    pool,
    `SELECT (SELECT COUNT(*) FROM student) AS students,
            COALESCE(SUM(ended_at IS NULL AND end_time > ?), 0) AS liveAuctions,
            COUNT(winner_id) AS auctionsWon,
            COALESCE(SUM(IF(winner_id IS NULL, 0, current_bid)), 0) AS winningBidsTotal
     FROM auction`,
    [new Date()],
  );

  return {
    students: Number(totals.students),
    liveAuctions: Number(totals.liveAuctions),
    auctionsWon: Number(totals.auctionsWon),
    winningBidsTotal: Number(totals.winningBidsTotal),
  };
}
