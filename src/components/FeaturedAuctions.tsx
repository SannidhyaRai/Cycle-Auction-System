import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

export function FeaturedAuctions() {
  const [auctions, setAuctions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("http://localhost:4000/api/auctions")
      .then(res => res.json())
      .then(data => {
        console.log("[FeaturedAuctions] API response:", data);
        setAuctions((data.auctions || []).slice(0, 3).map((a: any) => ({
          id: a.id,
          image: a.image,
          title: a.title,
          seller: a.seller,
          sellerInitial: a.sellerInitial,
          condition: a.condition,
          timeLeft: a.timeLeft,
          currentBid: `₹${a.currentBid.toLocaleString()}`,
          bids: a.bids,
        })));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <section className="py-20 px-6 bg-gradient-to-b from-background to-muted/30">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-80 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (auctions.length === 0) return null;
  return (
    <section className="py-20 px-6 bg-gradient-to-b from-background to-muted/30">
      <div className="mx-auto max-w-7xl">
        <div className="flex items-end justify-between mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Live Right Now
            </span>
            <h2 className="font-heading text-3xl font-bold text-foreground mt-2 md:text-4xl">
              Featured Auctions
            </h2>
          </div>
          <Link to="/auctions" className="hidden text-sm font-medium text-primary hover:text-teal-dark transition-colors md:inline-flex items-center gap-1">
            View all →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {auctions.map((auction, i) => (
            <motion.div
              key={auction.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              onClick={() => window.location.replace(`/auctions/${auction.id}`)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-border bg-card shadow-md transition-all duration-300 hover:shadow-2xl hover:shadow-primary/10 hover:-translate-y-1"
            >
              <div className="relative overflow-hidden bg-muted">
                <img
                  src={auction.image}
                  alt={auction.title}
                  loading="lazy"
                  width={640}
                  height={512}
                  className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                    auction.condition === "New"
                      ? "bg-green-500 text-white"
                      : auction.condition === "Like New"
                      ? "bg-blue-500 text-white"
                      : "bg-orange-500 text-white"
                  }`}>
                    {auction.condition}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-xs text-white">
                      <Clock className="h-3 w-3" />
                      {auction.timeLeft}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">
                      {auction.sellerInitial}
                    </div>
                    <p className="text-xs text-muted-foreground">by {auction.seller}</p>
                  </div>
                  <h3 className="font-heading text-base font-bold text-card-foreground leading-snug">
                    {auction.title}
                  </h3>

                  <div className="flex items-end justify-between pt-2 border-t border-border">
                    <div>
                      <p className="text-xs text-muted-foreground">Current Bid</p>
                      <p className="font-heading text-2xl font-bold text-foreground">{auction.currentBid}</p>
                      <p className="text-xs text-muted-foreground">{auction.bids} bids</p>
                    </div>
                    <span className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-teal-dark">
                      Bid Now
                    </span>
                  </div>
                </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 text-center md:hidden">
          <Link to="/auctions" className="text-sm font-medium text-primary">View all auctions →</Link>
        </div>
      </div>
    </section>
  );
}