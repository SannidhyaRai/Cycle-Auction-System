import { motion } from "framer-motion";
import { ArrowUpRight, Clock, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import heroCycle from "@/assets/hero-cycle.jpg";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-16">
      {/* Background decorative circles */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full border border-border/50 opacity-40" />
        <div className="absolute -right-16 top-0 h-[400px] w-[400px] rounded-full border border-border/50 opacity-30" />
        <div className="absolute -left-20 bottom-0 h-[300px] w-[300px] rounded-full border border-border/50 opacity-30" />
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-12 px-6 py-20 lg:flex-row lg:py-28">
        {/* Left content */}
        <div className="flex-1 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-live/30 bg-live/10 px-4 py-1.5 text-xs font-semibold text-live">
              <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse" />
              Live Auctions Running Now
            </span>
          </motion.div>

          <motion.h1
            className="font-heading text-5xl font-bold leading-[1.1] tracking-tight text-foreground md:text-6xl lg:text-7xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Bid. <span className="text-primary">Win.</span>{" "}
            <span className="text-amber">Ride.</span>
          </motion.h1>

          <motion.p
            className="max-w-lg text-lg text-muted-foreground leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            The campus cycle marketplace built for Shiv Nadar University students.
            List your cycle, watch bids roll in, and get the best deal — all within
            your university community.
          </motion.p>

          <motion.div
            className="flex flex-wrap items-center gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Link to="/auctions" className="group inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-teal-dark hover:shadow-xl hover:shadow-primary/30">
              Start Bidding
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link to="/sell" className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-6 py-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent">
              List Your Cycle
              <ChevronRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="flex -space-x-2">
              {["A", "P", "R", "S"].map((letter, i) => (
                <div
                  key={letter}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-primary text-xs font-bold text-primary-foreground"
                  style={{ zIndex: 4 - i }}
                >
                  {letter}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">500+</span> Shiv Nadar University students already bidding
            </p>
          </motion.div>
        </div>

        {/* Right — Hero auction card */}
        <motion.div
          className="relative flex-1 max-w-lg w-full"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
        >
          <div className="rounded-2xl border border-border bg-card shadow-2xl shadow-foreground/5 overflow-hidden">
            <div className="relative">
              <img
                src={heroCycle}
                alt="Trek FX3 Disc — 2023"
                width={800}
                height={600}
                className="h-56 w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                New
              </span>
              <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-foreground/80 px-2.5 py-1 text-xs font-bold text-background">
                <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse" />
                LIVE
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Listed by Arjun K. • <span className="text-primary font-medium">SNU Verified</span>
                </p>
                <h3 className="font-heading text-lg font-bold text-card-foreground mt-0.5">
                  Trek FX3 Disc — 2023
                </h3>
              </div>

              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Auction ends in</span>
              </div>

              <div className="flex items-center gap-2">
                {[
                  { val: "01", label: "HRS" },
                  { val: "29", label: "MIN" },
                  { val: "59", label: "SEC" },
                ].map((t, i) => (
                  <div key={t.label} className="flex items-center gap-2">
                    <div className="flex flex-col items-center rounded-lg bg-primary px-3 py-2">
                      <span className="font-heading text-lg font-bold text-primary-foreground leading-none">
                        {t.val}
                      </span>
                      <span className="text-[10px] text-primary-foreground/70 uppercase">
                        {t.label}
                      </span>
                    </div>
                    {i < 2 && <span className="text-lg font-bold text-muted-foreground">:</span>}
                  </div>
                ))}
              </div>

              <div className="flex items-end justify-between pt-1">
                <div>
                  <p className="text-xs text-muted-foreground">Current Bid</p>
                  <p className="font-heading text-2xl font-bold text-amber">₹8,500</p>
                  <p className="text-xs text-muted-foreground">12 bids</p>
                </div>
                <button className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-teal-dark">
                  Place Bid →
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Stats bar */}
      <div className="border-y border-border bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-6 py-6 md:grid-cols-4">
          {[
            { value: "500+", label: "Active Students" },
            { value: "200+", label: "Cycles Sold" },
            { value: "SNU", label: "Verified Platform" },
            { value: "₹2L+", label: "Total Traded" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
