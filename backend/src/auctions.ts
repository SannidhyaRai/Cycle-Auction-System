import { pool } from "./db.js";
import { PORT } from "./env.js";
import { cycleTitle } from "./format.js";

const PUBLIC_BACKEND_URL = (process.env.PUBLIC_BACKEND_URL || `http://localhost:${PORT}`).replace(/\/$/, "");

export const toPublicUploadUrl = (photoUrl?: string | null) => {
  if (!photoUrl) return null;
  if (/^https?:\/\//i.test(photoUrl)) return photoUrl;
  const filename = String(photoUrl).replace(/^\/?uploads\//, "");
  return `${PUBLIC_BACKEND_URL}/uploads/${filename}`;
};

export const auctionToResponse = (row: any) => {
  const currentBid = Number(row.current_bid ?? row.min_bid ?? 0);
  const endTime = new Date(row.end_time);
  const now = new Date();
  const remainingMs = Math.max(0, endTime.getTime() - now.getTime());
  const hours = Math.floor(remainingMs / (1000 * 60 * 60));
  const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const isEnded = remainingMs === 0 || !!row.ended_at;

  return {
    id: String(row.auction_id),
    cycleId: Number(row.cycleId ?? 0),
    title: cycleTitle(row),
    brand: row.brand ?? "Unknown Brand",
    year: row.model_year ?? null,
    category: row.category ?? "Unknown category",
    condition: row.cycle_condition ?? null,
    seller: row.sellerName ?? "Seller",
    sellerInitial: row.sellerName ? String(row.sellerName).trim().charAt(0).toUpperCase() : "S",
    winnerName: row.winnerName ?? null,
    endTime: row.end_time,
    timeLeft: `${hours}h ${minutes}m`,
    currentBid,
    baseBid: Number(row.min_bid ?? 0),
    bids: Number(row.bidCount ?? 0),
    description: row.description ?? "No description available.",
    endingSoon: !isEnded && remainingMs < 3600000,
    ended: isEnded,
    endedAt: row.ended_at ?? null,
    image: toPublicUploadUrl(row.photo) ?? "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=800&auto=format&fit=crop",
    specs: {
      frame: row.frame_size ?? "Standard",
      gears: row.gear_count ?? "Unknown",
      brakes: row.brake_type ?? "Unknown",
      wheel: row.frame_size ?? "Standard",
      weight: row.weight ? `${row.weight} kg` : null,
      colour: row.colour ?? "Unknown",
    },
  };
};

const bidToResponse = (row: any) => {
  const bidTime = new Date(row.bid_time);
  const now = new Date();
  const diffMs = now.getTime() - bidTime.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(minutes / 60);
  const time = hours >= 1 ? `${hours}h ago` : `${minutes}m ago`;

  return {
    name: row.bidderName ?? "Anonymous",
    amount: Number(row.amount),
    time,
  };
};

/** Everything the auction page shows, or null if there is no such auction. */
export async function getAuctionDetail(auctionId: number) {
  const [rows] = await pool.query(
    `SELECT a.auction_id, a.start_time, a.end_time, a.ended_at, a.current_bid, a.min_bid, c.cycle_id AS cycleId, c.owner_id,
            c.title, c.brand, c.model, c.category, c.cycle_condition, c.model_year, c.colour, c.gear_count, c.brake_type, c.frame_size, c.weight, c.description,
            s.name AS sellerName, COUNT(b.bid_id) AS bidCount,
            a.winner_id, winner.name AS winnerName
     FROM auction a
     JOIN cycle c ON a.cycle_id = c.cycle_id
     JOIN student s ON c.owner_id = s.student_id
     LEFT JOIN student winner ON winner.student_id = a.winner_id
     LEFT JOIN bids b ON b.auction_id = a.auction_id
     WHERE a.auction_id = ?
     GROUP BY a.auction_id`,
    [auctionId],
  );
  const row = (rows as any[])[0];
  if (!row) return null;

  const [photoRows] = await pool.query(
    "SELECT photo_url FROM cycle_photos WHERE cycle_id = ? ORDER BY photo_id",
    [row.cycleId],
  );
  const photos = (photoRows as any[]).map((photo) => toPublicUploadUrl(photo.photo_url));

  const [bids] = await pool.query(
    `SELECT b.amount, b.bid_time, s.name AS bidderName
     FROM bids b
     JOIN student s ON b.bidder_id = s.student_id
     WHERE b.auction_id = ?
     ORDER BY b.bid_id DESC
     LIMIT 5`,
    [auctionId],
  );

  const auction = auctionToResponse(row);
  return {
    auction: { ...auction, photos, image: photos[0] ?? auction.image },
    bidders: (bids as any[]).map(bidToResponse),
    serverTime: new Date(),
    ownerId: row.owner_id as string,
    winnerId: row.winner_id as string | null,
  };
}
