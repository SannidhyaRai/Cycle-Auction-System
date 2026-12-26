"use client";

import { createFileRoute, Link } from "@tanstack/react-router";
import { API_URL } from "@/lib/config";
import { CATEGORIES, CONDITIONS, formatRupees } from "@/lib/cycles";
import cycle1 from "@/assets/cycle-1.jpg";
import { Plus, Eye, Gavel } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

export const Route = createFileRoute("/auctions/")({
  component: AuctionsPage,
  head: () => ({
    meta: [
      { title: "Browse Auctions — CycleHub SNU" },
      { name: "description", content: "Browse live cycle auctions from verified Shiv Nadar University students. Bid, win, and ride." },
      { property: "og:title", content: "Browse Auctions — CycleHub SNU" },
      { property: "og:description", content: "Live cycle auctions on the SNU campus marketplace." },
    ],
  }),
});

const categories = ["All", ...CATEGORIES];
const conditions = ["All", ...CONDITIONS];

type AuctionSummary = {
  id: number;
  cycleId: number;
  title: string;
  brand: string;
  year: number | null;
  category: string;
  condition: string | null;
  seller: string;
  currentBid: number;
  baseBid: number;
  bids: number;
  watching: number;
  description: string;
  endingSoon: boolean;
  ended: boolean;
  timeLeft?: string;
  image?: string;
  photo?: string;
};

const defaultPhoto = cycle1;

function AuctionsPage() {
  const [cat, setCat] = useState("All");
  const [cond, setCond] = useState("All");
  const [status, setStatus] = useState<"live" | "ended">("live");
  const [list, setList] = useState<AuctionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/api/auctions`)
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json()).message || "Failed to load auctions");
        return res.json();
      })
      .then((data) => {
        if (active) setList(data.auctions ?? []);
      })
      .catch((err) => {
        if (active) setError(err.message ?? "Unable to load auctions");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const liveCount = list.filter((a) => !a.ended).length;

  const filtered = list.filter(
    (a) => (cat === "All" || a.category === cat) && (cond === "All" || a.condition === cond) && (status === "live" ? !a.ended : a.ended),
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <section className="pt-28 pb-12 px-6 border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            {liveCount} auction{liveCount !== 1 ? "s" : ""} live right now
          </span>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-4xl font-bold text-foreground md:text-5xl">
                Browse Auctions
              </h1>
              <p className="mt-2 text-muted-foreground">
                Verified Shiv Nadar University students only · Secure payments · Campus exchange
              </p>
            </div>

            <Link
              to="/sell"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-teal-dark transition-colors"
            >
              <Plus className="h-4 w-4" /> List Your Cycle
            </Link>
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-10 px-6">
        <div className="mx-auto max-w-7xl">

          <div className="flex flex-wrap gap-2 mb-4">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  cat === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-8 text-sm">
            <span className="font-medium text-muted-foreground">Condition:</span>
            {conditions.map((c) => (
              <button
                key={c}
                onClick={() => setCond(c)}
                className={`rounded-full px-3 py-1 transition ${
                  cond === c
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setStatus("live")}
              className={`rounded-full px-5 py-1.5 text-sm font-medium transition ${
                status === "live"
                  ? "bg-green-600 text-white"
                  : "bg-muted text-muted-foreground hover:bg-accent"
              }`}
            >
              Live ({liveCount})
            </button>
            <button
              onClick={() => setStatus("ended")}
              className={`rounded-full px-5 py-1.5 text-sm font-medium transition ${
                status === "ended"
                  ? "bg-muted-foreground text-background"
                  : "bg-muted text-muted-foreground hover:bg-accent"
              }`}
            >
              Ended
            </button>
          </div>

          <p className="mb-6 text-sm text-muted-foreground">
            Showing {filtered.length} auctions
          </p>

          {loading ? (
            <div className="rounded-3xl border border-border bg-card p-8 text-center text-foreground">
              Loading auctions…
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-destructive bg-destructive/10 p-8 text-center text-destructive">
              {error}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <Link
                  key={a.id}
                  to="/auctions/$id"
                  params={{ id: String(a.id) }}
                  className="group block overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-xl hover:shadow-foreground/5"
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={a.image || (a.photo ? `${API_URL}${a.photo}` : defaultPhoto)}
                      alt={a.title}
                      loading="lazy"
                      className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <div className="absolute left-3 top-3 flex gap-2">
                      {a.condition && <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                        a.condition === "New"
                          ? "bg-primary text-primary-foreground"
                          : "bg-card/90 text-foreground"
                      }`}>
                        {a.condition}
                      </span>}

                      {a.endingSoon && (
                        <span className="rounded-md bg-amber px-2.5 py-1 text-xs font-bold text-amber-foreground">
                          Ending Soon
                        </span>
                      )}
                    </div>

                    <span className="absolute right-3 top-3 rounded-md bg-foreground/70 px-2.5 py-1 text-xs font-bold text-background">
                      {a.timeLeft}
                    </span>
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                      {a.category}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {[a.brand, a.year, `Listed by ${a.seller}`].filter(Boolean).join(" · ")}
                    </p>

                    <h3 className="font-heading text-base font-bold text-card-foreground leading-snug group-hover:underline">
                      {a.title}
                    </h3>

                    <div className="flex items-end justify-between pt-3 border-t border-border">
                      <div>
                        <p className="text-xs text-muted-foreground">Current Bid</p>
                        <p className="font-heading text-xl font-bold text-amber">
                          {formatRupees(a.currentBid)}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                          <Gavel className="h-3 w-3" /> {a.bids} bids
                          <Eye className="h-3 w-3 ml-1" /> {a.watching} watching
                        </p>
                      </div>

                      <span className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                        Bid Now
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
