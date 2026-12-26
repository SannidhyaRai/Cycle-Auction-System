"use client";

import { createFileRoute, Link } from "@tanstack/react-router";
import { Bike, Tag, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import { formatRupees } from "@/lib/cycles";

type Listing = {
  cycleId: number;
  title: string;
  year: number | null;
  condition: string | null;
  currentBid: number;
  bidCount: number;
  hasEnded: boolean;
  winnerName: string | null;
  handedOver: boolean;
  /** Both are null when the cycle was never put up for auction. */
  auctionId: number | null;
  endTime: string | null;
};

export const Route = createFileRoute("/my-listings")({
  component: MyListingsPage,
});

function MyListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const { token, loading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/my-listings`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setListings(data.listings || []);
      })
      .catch(err => console.error("Failed to fetch listings:", err))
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
          <h1 className="font-heading text-3xl font-bold text-foreground">My Listings</h1>
          <p className="text-muted-foreground mt-1">Manage your cycle listings</p>
        </div>

        {listings.length === 0 ? (
          <div className="text-center p-12 rounded-2xl border border-border">
            <Tag className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium mb-4">No listings yet</p>
            <Link to="/sell" className="inline-block bg-primary px-6 py-3 rounded-lg text-white font-medium hover:bg-teal-600">
              List Your Cycle
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {listings.map((listing) => {
              const cardContent = (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-heading text-lg font-bold">{listing.title}</h3>
                      <p className="text-sm text-muted-foreground">{[listing.year && `${listing.year} model`, listing.condition].filter(Boolean).join(" · ")}</p>
                    </div>
                    {listing.auctionId ? (
                      listing.hasEnded ? (
                        <span className="px-3 py-1 rounded-full bg-amber/15 text-amber-foreground text-sm font-medium">
                          Auction Ended
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-sm font-medium">
                          Live Auction
                        </span>
                      )
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-sm font-medium">
                        No Auction Yet
                      </span>
                    )}
                  </div>
                  {listing.endTime ? (
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Current Bid</p>
                        <p className="font-bold text-lg">{formatRupees(listing.currentBid)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Bids Received</p>
                        <p className="font-bold text-lg flex items-center gap-1">
                          <Users className="h-4 w-4" />
                          {listing.bidCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Ends</p>
                        <p className="font-bold text-sm">{new Date(listing.endTime).toLocaleString()}</p>
                      </div>
                    </div>
                  ) : (
                    <Link to="/sell" className="inline-block bg-primary px-4 py-2 rounded-lg text-white text-sm font-medium hover:bg-teal-600">
                      Create Auction
                    </Link>
                  )}
                  {listing.hasEnded && (
                    <p className="mt-4 text-sm text-muted-foreground">
                      {!listing.winnerName
                        ? "Auction ended without a winner."
                        : listing.handedOver
                          ? `Handed over to ${listing.winnerName}.`
                          : `Sold to ${listing.winnerName}. Open the auction for their contact details.`}
                    </p>
                  )}
                </>
              );

              return listing.auctionId ? (
                <Link key={listing.cycleId} to="/auctions/$id" params={{ id: String(listing.auctionId) }} className="block rounded-2xl border border-border bg-card p-6 hover:bg-muted transition-colors">
                  {cardContent}
                </Link>
              ) : (
                <div key={listing.cycleId} className="rounded-2xl border border-border bg-card p-6">
                  {cardContent}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
