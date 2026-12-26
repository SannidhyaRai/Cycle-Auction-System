import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";

export type SiteStats = {
  students: number;
  liveAuctions: number;
  auctionsWon: number;
  winningBidsTotal: number;
};

/** Live counts from the database. Null while loading or if they could not be loaded. */
export function useSiteStats() {
  const [stats, setStats] = useState<SiteStats | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`${API_URL}/api/stats`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => active && setStats(data))
      .catch(() => {}); // Leave the numbers out rather than show wrong ones

    return () => {
      active = false;
    };
  }, []);

  return stats;
}
