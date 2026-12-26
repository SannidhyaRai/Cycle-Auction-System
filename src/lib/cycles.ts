// Keep these in step with listingSchema in backend/src/validation.ts.
export const CATEGORIES = ["Road", "Mountain", "Hybrid", "City", "Electric", "Vintage"];
export const CONDITIONS = ["New", "Like New", "Good", "Fair"];
export const DURATIONS = ["12", "24", "48", "72"];

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const LIMITS = { title: 100, shortText: 45, description: 1000, price: 999_999, minYear: 1900 };

// Keep this in step with LATE_BID_WINDOW_MS in backend/src/services/bidding.ts.
export const LATE_BID_MINUTES = 2;

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** One auction, as shown in lists. */
export type Auction = {
  id: string;
  title: string;
  brand: string;
  year: number | null;
  category: string;
  condition: string | null;
  seller: string;
  sellerInitial: string;
  winnerName: string | null;
  endTime: string;
  timeLeft: string;
  currentBid: number;
  baseBid: number;
  bids: number;
  description: string;
  endingSoon: boolean;
  ended: boolean;
  endedAt: string | null;
  image: string;
  specs: Record<string, string | null>;
};

/** What the backend sends for the auction page, both from the API and as live updates. */
export type AuctionState = {
  auction: Auction & {
    photos: string[];
    /** Only in API responses. Live updates go to everyone, so they leave these out. */
    isOwner?: boolean;
    isWinner?: boolean;
  };
  bidders: { name: string; amount: number; time: string }[];
  serverTime: string;
};
