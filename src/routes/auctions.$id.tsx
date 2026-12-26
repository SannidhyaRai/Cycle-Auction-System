"use client";

import { createFileRoute, Link } from "@tanstack/react-router";
import { Footer } from "@/components/Footer";
import { Handover } from "@/components/Handover";
import { useLiveSocket } from "@/hooks/use-live-socket";
import { useAuth } from "@/lib/auth";
import { API_URL } from "@/lib/config";
import { formatRupees, LATE_BID_MINUTES, type AuctionState } from "@/lib/cycles";
import { ArrowLeft, ShieldCheck, MapPin, ChevronLeft, ChevronRight, Headset } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const MIN_BID_INCREMENT = 100;

function formatTimeLeft(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m ${seconds % 60}s`;
}

export const Route = createFileRoute("/auctions/$id")({
  component: AuctionDetail,
  loader: async ({ params }): Promise<AuctionState> => {
    try {
      const res = await fetch(`${API_URL}/api/auctions/${params.id}`);
      if (!res.ok) throw new Error("Auction not found");
      return await res.json();
    } catch (error) {
      console.error("[AUCTION-DETAIL] Error:", error);
      throw new Error("Failed to load auction");
    }
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.auction
      ? [
          { title: `${loaderData.auction.title} - CycleHub SNU` },
          { name: "description", content: loaderData.auction.description },
          { property: "og:title", content: loaderData.auction.title },
          { property: "og:description", content: loaderData.auction.description },
        ]
      : [{ title: "Auction - CycleHub SNU" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex items-center justify-center px-6 pt-20">
        <div className="text-center">
          <h1 className="font-heading text-3xl font-bold">Auction not found</h1>
          <Link to="/auctions" className="mt-4 inline-block text-primary font-semibold">
            Back to auctions
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6">
      <p className="text-destructive">{error instanceof Error ? error.message : "Failed to load auction"}</p>
    </div>
  ),
});

function AuctionDetail() {
  const loaderData = Route.useLoaderData();
  const [{ auction, bidders }, setLive] = useState(loaderData);
  const { token } = useAuth();
  const { currentBid, bids: bidsCount } = auction;
  const [bid, setBid] = useState("");
  const [loading, setLoading] = useState(false);
  const [complaint, setComplaint] = useState("");
  const [complaintLoading, setComplaintLoading] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  // Unknown until the page is running in the browser, so it matches the server's HTML.
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [clockOffset, setClockOffset] = useState(0);
  const [firstEndTime, setFirstEndTime] = useState(loaderData.auction.endTime);
  // A late bid moved the end while this page was open.
  const isExtended = auction.endTime > firstEndTime;
  const isEnded = Boolean(auction.ended) || remainingMs === 0;
  // The backend picks the winner moments after the auction ends.
  const isSettled = Boolean(auction.endedAt);
  const hasWinner = Boolean(auction.winnerName);
  const photos = auction.photos;
  const currentImage = photos[photoIndex] || auction.image;
  const totalPhotos = photos.length || 1;
  const minNext = Math.ceil(Number(currentBid) + MIN_BID_INCREMENT);
  const quickBids = [0, 1, 2, 3].map((step) => minNext + step * MIN_BID_INCREMENT);

  useEffect(() => {
    setLive(loaderData);
    setFirstEndTime(loaderData.auction.endTime);
  }, [loaderData]);

  const applyUpdate = useCallback((fresh: AuctionState) => {
    setLive((prev) => {
      const old = prev.auction;
      const next = fresh.auction;
      // Live messages and refreshes can overtake each other, so never go back in time.
      const isStale = next.id !== old.id || next.bids < old.bids || (old.endedAt && !next.endedAt);
      if (isStale) return prev;

      // Live messages go to everyone, so they do not say who is looking at the page.
      const { isOwner = old.isOwner, isWinner = old.isWinner } = next;
      return { ...fresh, auction: { ...next, isOwner, isWinner } };
    });
    // Count down on the server's clock, because the device's clock may be wrong.
    setClockOffset(new Date(fresh.serverTime).getTime() - Date.now());
  }, []);

  const isLive = useLiveSocket(isSettled ? null : `/api/auctions/${auction.id}/live`, applyUpdate);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/auctions/${auction.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) applyUpdate(await res.json());
    } catch (error) {
      // One missed refresh does not matter: another follows shortly
      console.warn("Background sync dropped:", error);
    }
  }, [auction.id, token, applyUpdate]);

  // Without a live connection, refresh often. With one, only as a safety net.
  useEffect(() => {
    refresh();
    if (isSettled) return;

    const interval = setInterval(refresh, isLive ? 30_000 : 3000);
    return () => clearInterval(interval);
  }, [refresh, isSettled, isLive]);

  useEffect(() => {
    const endMs = new Date(auction.endTime).getTime();
    const tick = () => setRemainingMs(Math.max(0, endMs - Date.now() - clockOffset));

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [auction.endTime, clockOffset]);

  const placeBid = async () => {
    if (!token) return toast.error("Please login to bid");
    if (isEnded) return toast.error("This auction has already ended");

    const amount = Number(bid);
    if (!bid || Number.isNaN(amount)) return toast.error("Enter a valid bid amount");
    if (!Number.isInteger(amount)) return toast.error("Bid must be a whole INR amount");
    if (amount < minNext) return toast.error(`Bid must be at least ${formatRupees(minNext)}`);

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auctions/${auction.id}/bids`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount }),
      });

      const data = await res.json();
      if (!res.ok) {
        return toast.error(data.message || "Failed to place bid");
      }

      await refresh();
      setBid("");
      toast.success(`Bid of ${formatRupees(amount)} placed!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to place bid");
    } finally {
      setLoading(false);
    }
  };

  const submitComplaint = async () => {
    if (!token) return toast.error("Please login to submit a complaint");
    if (!complaint.trim()) return toast.error("Enter your complaint first");

    setComplaintLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auctions/${auction.id}/complaints`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ description: complaint.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        return toast.error(data.message || "Failed to submit complaint");
      }

      setComplaint("");
      toast.success("Complaint submitted. An admin will review it.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit complaint");
    } finally {
      setComplaintLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="pt-24 pb-16 px-6">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/auctions"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition mb-6"
          >
            <ArrowLeft className="h-4 w-4" /> Browse Auctions
          </Link>

          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="overflow-hidden rounded-2xl border border-border bg-card relative group cursor-pointer">
                <img
                  src={currentImage}
                  alt={auction.title}
                  onClick={() => setZoomed(true)}
                  className="aspect-[4/3] w-full object-cover transition-opacity"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPhotoIndex((i) => (i - 1 + photos.length) % photos.length); }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground opacity-0 group-hover:opacity-100 transition hover:bg-background"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPhotoIndex((i) => (i + 1) % photos.length); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-background/80 text-foreground opacity-0 group-hover:opacity-100 transition hover:bg-background"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {photos.map((_, i) => (
                        <button
                          key={i}
                          onClick={(e) => { e.stopPropagation(); setPhotoIndex(i); }}
                          className={`h-2 w-2 rounded-full transition ${i === photoIndex ? "bg-white" : "bg-white/50"}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>

              {zoomed && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
                  onClick={() => setZoomed(false)}
                >
                  <button
                    onClick={() => setZoomed(false)}
                    className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white text-xl hover:bg-white/30 transition"
                  >
                    ✕
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setPhotoIndex((i) => (i - 1 + totalPhotos) % totalPhotos); }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition"
                  >
                    <ChevronLeft className="h-7 w-7" />
                  </button>
                  <img
                    src={currentImage}
                    alt={auction.title}
                    onClick={(e) => e.stopPropagation()}
                    className="max-h-full max-w-full object-contain rounded-lg"
                  />
                  <button
                    onClick={(e) => { e.stopPropagation(); setPhotoIndex((i) => (i + 1) % totalPhotos); }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 transition"
                  >
                    <ChevronRight className="h-7 w-7" />
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    {Array.from({ length: totalPhotos }).map((_, i) => (
                      <button
                        key={i}
                        onClick={(e) => { e.stopPropagation(); setPhotoIndex(i); }}
                        className={`h-2.5 w-2.5 rounded-full transition ${i === photoIndex ? "bg-white" : "bg-white/40"}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {[auction.brand, auction.category, auction.year, auction.condition].filter(Boolean).join(" · ")}
                </p>

                <h1 className="mt-2 font-heading text-3xl font-bold text-foreground md:text-4xl">
                  {auction.title}
                </h1>

                <p className="mt-6 whitespace-pre-line break-words leading-relaxed text-foreground/80">
                  {auction.description}
                </p>

                <h2 className="mt-10 font-heading text-xl font-bold">Specifications</h2>

                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {Object.entries(auction.specs).map(([key, value]) => (
                    <div key={key} className="rounded-xl border border-border bg-card p-4">
                      <dt className="text-xs uppercase text-muted-foreground">{key}</dt>
                      <dd className="mt-1 font-semibold text-foreground">{value}</dd>
                    </div>
                  ))}
                </dl>

                <h2 className="mt-10 font-heading text-xl font-bold">About the Seller</h2>

                <div className="mt-4 flex items-center gap-4 rounded-xl border border-border bg-card p-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                    {auction.sellerInitial}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">{auction.seller}</p>
                    <p className="text-xs text-muted-foreground">
                      Campus listing
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-lg shadow-foreground/5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {isEnded ? "Auction status" : "Auction ends in"}
                  </p>
                  {isLive && !isEnded && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-live" title="New bids appear instantly">
                      <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse" /> Live
                    </span>
                  )}
                </div>

                {isEnded ? (
                  <div className="mt-3 rounded-lg border border-green-500/40 bg-green-500/10 px-4 py-3 text-sm font-semibold text-green-700">
                    {hasWinner
                      ? `Auction Winner: ${auction.winnerName}`
                      : isSettled
                        ? "Auction ended with no bids."
                        : "Auction ended. Confirming the result..."}
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg bg-foreground px-4 py-3 text-center">
                    <div className="font-heading text-2xl font-bold text-background">
                      {remainingMs === null ? auction.timeLeft : formatTimeLeft(remainingMs)}
                    </div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-background/70">
                      Time remaining
                    </div>
                  </div>
                )}
                {!isEnded && (
                  <p role="status" className="mt-2 text-center text-xs text-muted-foreground">
                    {isExtended ? (
                      // A new key replays the animation on every extension
                      <span key={auction.endTime} className="font-semibold text-amber animate-in fade-in zoom-in-95 duration-500">
                        Extended! A late bid reset the timer to {LATE_BID_MINUTES} minutes.
                      </span>
                    ) : (
                      `A bid in the last ${LATE_BID_MINUTES} minutes resets the timer to ${LATE_BID_MINUTES} minutes.`
                    )}
                  </p>
                )}

                {isSettled && hasWinner && token && (auction.isOwner || auction.isWinner) && (
                  <Handover key={auction.id} auctionId={auction.id} />
                )}

                <div className="mt-6">
                  <p className="text-xs text-muted-foreground">Current Highest Bid</p>
                  {/* A new key replays the animation whenever the price changes */}
                  <p key={currentBid} className="font-heading text-4xl font-bold text-amber animate-in fade-in zoom-in-95 duration-500">
                    {formatRupees(currentBid)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {bidsCount} bids · Base: {formatRupees(auction.baseBid)}
                  </p>
                </div>

                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold text-foreground">
                    Quick bids · min {formatRupees(minNext)}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {quickBids.map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setBid(String(amount))}
                        disabled={isEnded || auction.isOwner}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:opacity-50"
                      >
                        {formatRupees(amount)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <div className="flex flex-1 items-center rounded-lg border border-input bg-background px-3">
                    <span className="text-muted-foreground">₹</span>
                    <input
                      type="number"
                      value={bid}
                      onChange={(e) => setBid(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") placeBid();
                      }}
                      placeholder={`Min ${minNext}`}
                      min={minNext}
                      step={MIN_BID_INCREMENT}
                      disabled={isEnded || auction.isOwner}
                      className="w-full bg-transparent px-2 py-2 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={placeBid}
                  disabled={loading || isEnded || auction.isOwner}
                  className="mt-3 w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground transition hover:bg-teal-dark disabled:opacity-50"
                >
                  {isEnded ? "Auction Ended" : auction.isOwner ? "This is your listing" : loading ? "Placing..." : "Place Bid"}
                </button>

                <div className="mt-6 rounded-lg border border-border bg-background p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">Recent bidders</p>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      Latest
                    </span>
                  </div>

                  {bidders.length > 0 ? (
                    <ul className="space-y-3">
                      {bidders.map((bidEntry) => (
                        <li
                          key={`${bidEntry.name}-${bidEntry.amount}-${bidEntry.time}`}
                          className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-foreground">{bidEntry.name}</p>
                            <p className="text-xs text-muted-foreground">{bidEntry.time}</p>
                          </div>
                          <p className="text-sm font-bold text-amber">
                            {formatRupees(bidEntry.amount)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No bids yet. Be the first!</p>
                  )}
                </div>

                {isEnded && hasWinner && (
                  <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-foreground">
                    {auction.winnerName} won this auction at {formatRupees(currentBid)}.
                  </div>
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                  You need an account with an @snu.edu.in email to bid.{" "}
                  <Link to="/register" className="font-semibold text-primary">
                    Register free
                  </Link>
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 shadow-lg shadow-foreground/5">
                <h2 className="font-heading text-lg font-bold text-foreground">Report an issue</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Found suspicious behavior or a listing problem? Send a complaint to the admin team.
                </p>
                <textarea
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  maxLength={150}
                  placeholder="Describe the issue in a few words..."
                  className="mt-4 min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Keep it specific so admins can act quickly.</span>
                  <span>{complaint.length}/150</span>
                </div>
                <button
                  onClick={submitComplaint}
                  disabled={complaintLoading}
                  className="mt-4 w-full rounded-lg border border-border bg-background py-3 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:opacity-50"
                >
                  {complaintLoading ? "Submitting..." : "Submit Complaint"}
                </button>
              </div>

              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> @snu.edu.in email required to join
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" /> Campus-only exchange
                </li>
                <li className="flex items-center gap-2">
                  <Headset className="h-4 w-4 text-primary" /> Report problems to the admin team
                </li>
              </ul>
            </aside>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

