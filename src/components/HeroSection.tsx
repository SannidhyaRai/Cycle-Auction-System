import { motion } from "framer-motion";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { StatsBar } from "@/components/SiteStats";
import { useSiteStats } from "@/hooks/use-site-stats";

export function HeroSection() {
  const stats = useSiteStats();
  const live = stats?.liveAuctions ?? 0;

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
            {live > 0 ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-live/30 bg-live/10 px-4 py-1.5 text-xs font-semibold text-live">
                <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulse" />
                {live} live auction{live === 1 ? "" : "s"} right now
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-semibold text-muted-foreground">
                Campus cycle auctions
              </span>
            )}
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
        </div>
      </div>

      <StatsBar stats={stats} />
    </section>
  );
}
