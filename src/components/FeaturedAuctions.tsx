import { motion } from "framer-motion";
import cycle1 from "@/assets/cycle-1.jpg";
import cycle2 from "@/assets/cycle-2.jpg";
import cycle3 from "@/assets/cycle-3.jpg";

const auctions = [
  {
    id: 1,
    image: cycle1,
    title: "Trek FX3 Disc — 2023 Model",
    seller: "Arjun K.",
    condition: "New",
    timeLeft: "1h 29m",
    currentBid: "₹8,500",
    bids: 12,
  },
  {
    id: 2,
    image: cycle2,
    title: "Giant Talon 3 Mountain Bike",
    seller: "Priya S.",
    condition: "Used",
    timeLeft: "3h 29m",
    currentBid: "₹4,200",
    bids: 7,
  },
  {
    id: 3,
    image: cycle3,
    title: "Firefox Tread 700C City Bike",
    seller: "Rahul M.",
    condition: "Used",
    timeLeft: "7h 59m",
    currentBid: "₹3,100",
    bids: 5,
  },
];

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
          <button className="hidden text-sm font-medium text-primary hover:text-teal-dark transition-colors md:inline-flex items-center gap-1">
            View all →
          </button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {auctions.map((auction, i) => (
            <motion.div
              key={auction.id}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-xl hover:shadow-foreground/5"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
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
                  <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-teal-dark">
                    Place Bid
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 text-center md:hidden">
          <button className="text-sm font-medium text-primary">View all auctions →</button>
        </div>
      </div>
    </section>
  );
}
