import { useSiteStats, type SiteStats } from "@/hooks/use-site-stats";
import { formatRupees } from "@/lib/cycles";

const count = (value: number, one: string, many: string) => ({
  value: value.toLocaleString("en-IN"),
  label: value === 1 ? one : many,
});

const statItems = (stats: SiteStats) => [
  count(stats.students, "Student Joined", "Students Joined"),
  count(stats.auctionsWon, "Auction Won", "Auctions Won"),
  { value: formatRupees(stats.winningBidsTotal), label: "In Winning Bids" },
];

/** The bar under the homepage hero. */
export function StatsBar({ stats }: { stats: SiteStats | null }) {
  if (!stats) return null;

  const items = [count(stats.liveAuctions, "Live Auction", "Live Auctions"), ...statItems(stats)];

  return (
    <div className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-6 py-6 md:grid-cols-4">
        {items.map((stat) => (
          <div key={stat.label} className="text-center">
            <p className="font-heading text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The three counts on the dark login and register panels. */
export function PanelStats() {
  const stats = useSiteStats();

  return (
    <div className="grid min-h-12 grid-cols-3 gap-4 text-center">
      {stats &&
        statItems(stats).map((stat) => (
          <div key={stat.label}>
            <p className="font-heading text-2xl font-bold text-primary">{stat.value}</p>
            <p className="text-xs text-background/60">{stat.label}</p>
          </div>
        ))}
    </div>
  );
}
