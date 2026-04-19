import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowLeft, Eye, ShieldCheck, MapPin, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/auctions/$id")({
  component: AuctionDetail,
  loader: async ({ params }) => {
    const res = await fetch(`/api/auctions/${params.id}`);
    if (!res.ok) throw notFound();
    return res.json();
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.auction
      ? [
          { title: `${loaderData.auction.title} — CycleHub SNU` },
          { name: "description", content: loaderData.auction.description },
          { property: "og:title", content: loaderData.auction.title },
          { property: "og:description", content: loaderData.auction.description },
        ]
      : [{ title: "Auction — CycleHub SNU" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-6 pt-20">
        <div className="text-center">
          <h1 className="font-heading text-3xl font-bold">Auction not found</h1>
          <Link to="/auctions" className="mt-4 inline-block text-primary font-semibold">
            ← Back to auctions
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex items-center justify-center px-6">
      <p className="text-destructive">{error.message}</p>
    </div>
  ),
});

function AuctionDetail() {
  const { auction, bidders: initialBidders } = Route.useLoaderData();
  const [currentBid, setCurrentBid] = useState(auction.currentBid);
  const [bidsCount, setBidsCount] = useState(auction.bids);
  const [bidders, setBidders] = useState(initialBidders ?? []);
  const [bid, setBid] = useState("");
  const [loading, setLoading] = useState(false);

  const minNext = currentBid + 100;
  const quickBids = [minNext, currentBid + 300, currentBid + 600, currentBid + 1100];

  const placeBid = async () => {
    const amount = Number(bid);
    if (!bid || isNaN(amount)) return toast.error("Enter a valid bid amount");
    if (amount < minNext) return toast.error(`Bid must be at least ₹${minNext.toLocaleString()}`);

    setLoading(true);
    try {
      const res = await fetch(`/api/auctions/${auction.id}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, personId: 1 }),
      });

      if (!res.ok) {
        const err = await res.json();
        return toast.error(err.message || "Failed to place bid");
      }

      const data = await res.json();
      setCurrentBid(data.currentBid);
      setBidsCount((c: number) => c + 1);
      setBidders((prev: any) => [data.bid, ...prev].slice(0, 5));
      setBid("");
      toast.success(`Bid of ₹${amount.toLocaleString()} placed!`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to place bid");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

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
              <div className="overflow-hidden rounded-2xl border border-border bg-card">
                <img
                  src={auction.image}
                  alt={auction.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <div className="mt-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {auction.brand} · {auction.category} · {auction.year}
                </p>

                <h1 className="mt-2 font-heading text-3xl font-bold text-foreground md:text-4xl">
                  {auction.title}
                </h1>

                <p className="mt-2 text-sm text-muted-foreground flex items-center gap-2">
                  <Eye className="h-4 w-4" /> {auction.watching} watching
                </p>

                <p className="mt-6 text-foreground/80 leading-relaxed">
                  {auction.description}
                </p>

                <h2 className="mt-10 font-heading text-xl font-bold">
                  Specifications
                </h2>

                <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {(Object.entries(auction.specs) as [string, string][]).map(
                    ([k, v]) => (
                      <div
                        key={k}
                        className="rounded-xl border border-border bg-card p-4"
                      >
                        <dt className="text-xs uppercase text-muted-foreground">
                          {k}
                        </dt>
                        <dd className="mt-1 font-semibold text-foreground">
                          {v}
                        </dd>
                      </div>
                    )
                  )}
                </dl>

                <h2 className="mt-10 font-heading text-xl font-bold">
                  About the Seller
                </h2>

                <div className="mt-4 flex items-center gap-4 rounded-xl border border-border bg-card p-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
                    {auction.sellerInitial}
                  </div>

                  <div className="flex-1">
                    <p className="font-semibold text-foreground">
                      {auction.seller}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      SNU Verified · ⭐ 4.9 · 3 successful sales
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-24 lg:self-start space-y-6">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-lg shadow-foreground/5">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Auction ends in
                </p>

                <div className="mt-3 flex gap-2">
                  {[["01", "HRS"], ["30", "MIN"], ["00", "SEC"]].map(
                    ([n, l]) => (
                      <div
                        key={l}
                        className="flex-1 rounded-lg bg-foreground px-3 py-2 text-center"
                      >
                        <div className="font-heading text-2xl font-bold text-background">
                          {n}
                        </div>
                        <div className="text-[10px] font-semibold text-background/70">
                          {l}
                        </div>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-6">
                  <p className="text-xs text-muted-foreground">
                    Current Highest Bid
                  </p>
                  <p className="font-heading text-4xl font-bold text-amber">
                    ₹{currentBid.toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {bidsCount} bids · Base: ₹
                    {auction.baseBid.toLocaleString()}
                  </p>
                </div>

                <div className="mt-6">
                  <p className="text-sm font-semibold text-foreground mb-2">
                    Quick bids · min ₹{minNext.toLocaleString()}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {quickBids.map((b) => (
                      <button
                        key={b}
                        onClick={() => setBid(String(b))}
                        className="rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary transition"
                      >
                        ₹{b.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <div className="flex-1 flex items-center rounded-lg border border-input bg-background px-3">
                    <span className="text-muted-foreground">₹</span>
                    <input
                      type="number"
                      value={bid}
                      onChange={(e) => setBid(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") placeBid();
                      }}
                      placeholder={`Min ${minNext}`}
                      className="w-full bg-transparent py-2 px-2 text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  onClick={placeBid}
                  disabled={loading}
                  className="mt-3 w-full rounded-lg bg-primary py-3 text-sm font-bold text-primary-foreground hover:bg-teal-dark disabled:opacity-50 transition"
                >
                  {loading ? "Placing..." : "Place Bid →"}
                </button>

                <div className="mt-6 rounded-lg border border-border bg-background p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="text-sm font-semibold text-foreground">
                      Recent bidders
                    </p>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      Latest
                    </span>
                  </div>

                  {bidders.length > 0 ? (
                    <ul className="space-y-3">
                      {bidders.map((bidEntry: any) => (
                        <li
                          key={`${bidEntry.name}-${bidEntry.amount}-${bidEntry.time}`}
                          className="flex items-center justify-between rounded-lg border border-border bg-card p-3"
                        >
                          <div>
                            <p className="font-semibold text-foreground text-sm">
                              {bidEntry.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {bidEntry.time}
                            </p>
                          </div>
                          <p className="text-sm font-bold text-amber">
                            ₹{bidEntry.amount.toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No bids yet. Be the first!
                    </p>
                  )}
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  You must be a verified SNU student to bid.{" "}
                  <Link to="/register" className="text-primary font-semibold">
                    Register free
                  </Link>
                </p>
              </div>

              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> SNU verified
                  seller
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" /> Campus-only exchange
                </li>
                <li className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> Secure payment
                  gateway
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