import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import cycle1 from "@/assets/cycle-1.jpg";
import cycle2 from "@/assets/cycle-2.jpg";
import cycle3 from "@/assets/cycle-3.jpg";
import hero from "@/assets/hero-cycle.jpg";
import { Plus, Eye, Gavel } from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/auctions")({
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

const categories = ["All", "Road", "Mountain", "Hybrid", "City", "Electric", "Vintage"];
const conditions = ["All", "New", "Like New", "Good", "Fair"];

type AuctionSummary = {
  id: string;
  cycleId: number;
  title: string;
  brand: string;
  year: number;
  category: string;
  condition: string;
  seller: string;
  sellerInitial: string;
  timeLeft: string;
  currentBid: number;
  baseBid: number;
  bids: number;
  watching: number;
  description: string;
  endingSoon: boolean;
};

const imageMap: Record<number, string> = {
  1: cycle1,
  2: cycle2,
  3: cycle3,
  4: hero,
};

function AuctionsPage() {
  const [cat, setCat] = useState("All");
  const [cond, setCond] = useState("All");
  const [list, setList] = useState<AuctionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/auctions")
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

  const filtered = list.filter(
    (a) => (cat === "All" || a.category === cat) && (cond === "All" || a.condition === cond),
  );

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header */}
      <section className="pt-28 pb-12 px-6 border-b border-border bg-surface">
        <div className="mx-auto max-w-7xl">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            {list.length} auctions live right now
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
                  params={{ id: a.id }}
                  className="group overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-xl hover:shadow-foreground/5"
                >
                  <div className="relative overflow-hidden">
                    <img
                      src={imageMap[a.cycleId] ?? hero}
                      alt={a.title}
                      loading="lazy"
                      className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <div className="absolute left-3 top-3 flex gap-2">
                      <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                        a.condition === "New"
                          ? "bg-primary text-primary-foreground"
                          : "bg-card/90 text-foreground"
                      }`}>
                        {a.condition}
                      </span>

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
                      {a.brand} · {a.year} · Listed by {a.seller}
                    </p>

                    <h3 className="font-heading text-base font-bold text-card-foreground leading-snug hover:underline">
                      {a.title}
                    </h3>

                    <div className="flex items-end justify-between pt-3 border-t border-border">
                      <div>
                        <p className="text-xs text-muted-foreground">Current Bid</p>
                        <p className="font-heading text-xl font-bold text-amber">
                          ₹{a.currentBid.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                          <Gavel className="h-3 w-3" /> {a.bids} bids
                          <Eye className="h-3 w-3 ml-1" /> {a.watching} watching
                        </p>
                      </div>

                      <button
                        type="button"
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-teal-dark transition"
                      >
                        Bid Now
                      </button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}