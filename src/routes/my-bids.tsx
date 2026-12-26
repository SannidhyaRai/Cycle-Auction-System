"use client";

import { createFileRoute, Link } from "@tanstack/react-router";
import { Bike, Gavel, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { formatRupees } from "@/lib/cycles";

type Bid = {
  bidId: number;
  auctionId: number;
  cycleTitle: string;
  sellerName: string;
  amount: number;
  currentBid: number;
  endTime: string;
  hasEnded: boolean;
  isWinning: boolean;
  isWinner: boolean;
  handedOver: boolean;
};

export const Route = createFileRoute("/my-bids")({
  component: MyBidsPage,
});

function MyBidsPage() {
  const [bids, setBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const { token, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/my-bids`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setBids(data.bids || []);
      })
      .catch(err => console.error("Failed to fetch bids:", err))
      .finally(() => setLoading(false));
  }, [token, authLoading]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <Bike className="h-12 w-12 animate-spin text-primary mx-auto" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <div className="max-w-4xl mx-auto px-6 pt-28">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold text-foreground">My Bids</h1>
          <p className="text-muted-foreground mt-1">Track all your auction bids</p>
        </div>

        {bids.length === 0 ? (
          <div className="text-center p-12 rounded-2xl border border-border">
            <Gavel className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium mb-4">No bids yet</p>
            <Link to="/auctions" className="inline-block bg-primary px-6 py-3 rounded-lg text-white font-medium hover:bg-teal-600">
              Browse Auctions
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bids.map((bid) => (
              <Link key={bid.bidId} to="/auctions/$id" params={{ id: String(bid.auctionId) }}>
                <div className="rounded-2xl border border-border bg-card p-6 hover:bg-muted transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-heading text-lg font-bold">{bid.cycleTitle}</h3>
                      <p className="text-sm text-muted-foreground">by {bid.sellerName}</p>
                    </div>
                    {bid.hasEnded ? (
                      bid.isWinner ? (
                        <span className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
                          <Trophy className="h-4 w-4" />
                          Won
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-sm font-medium">
                          Auction Ended
                        </span>
                      )
                    ) : bid.isWinning ? (
                      <span className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
                        <Trophy className="h-4 w-4" />
                        Winning
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-sm font-medium">
                        Outbid
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Your Bid</p>
                      <p className="font-bold text-lg">{formatRupees(bid.amount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Current Bid</p>
                      <p className="font-bold text-lg">{formatRupees(bid.currentBid)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Ends</p>
                      <p className="font-bold text-sm">{new Date(bid.endTime).toLocaleString()}</p>
                    </div>
                  </div>
                  {bid.hasEnded && (
                    <p className="mt-4 text-sm text-muted-foreground">
                      {!bid.isWinner
                        ? "This auction has ended."
                        : bid.handedOver
                          ? "You won this auction and the cycle has been handed over."
                          : "You won this auction. Open it for the seller's contact details, and pay in person when you collect the cycle."}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
