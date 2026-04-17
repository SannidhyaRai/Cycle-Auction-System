import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { auctions as allAuctions } from "@/data/auctions";

const auctions = allAuctions.slice(0, 3).map((a) => ({
  id: a.id,
  image: a.image,
  title: a.title,
  seller: a.seller,
  condition: a.condition,
  timeLeft: a.timeLeft,
  currentBid: `₹${a.currentBid.toLocaleString()}`,
  bids: a.bids,
}));

export function FeaturedAuctions() {
  return (
    <section className="py-20 px-6">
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
            >
              <Link
                to="/auctions/$id"
                params={{ id: auction.id }}
                className="group block overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-xl hover:shadow-foreground/5"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={auction.image}
                    alt={auction.title}
                    loading="lazy"
                    width={640}
                    height={512}
                    className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-xs font-bold ${
                    auction.condition === "New"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}>
                    {auction.condition}
                  </span>
                  <span className="absolute right-3 top-3 rounded-md bg-foreground/70 px-2.5 py-1 text-xs font-bold text-background">
                    {auction.timeLeft}
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <p className="text-xs text-muted-foreground">Listed by {auction.seller}</p>
                  <h3 className="font-heading text-base font-bold text-card-foreground leading-snug">
                    {auction.title}
                  </h3>

                  <div className="flex items-end justify-between pt-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Current Bid</p>
                      <p className="font-heading text-xl font-bold text-amber">{auction.currentBid}</p>
                      <p className="text-xs text-muted-foreground">{auction.bids} bids placed</p>
                    </div>
                    <span className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-teal-dark">
                      Place Bid
                    </span>
                  </div>
                </div>
              </Link>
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
