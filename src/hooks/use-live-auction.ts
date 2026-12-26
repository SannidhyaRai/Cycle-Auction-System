import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";
import type { AuctionState } from "@/lib/cycles";

const MAX_RETRY_MS = 30_000;

/**
 * Receives an auction's new state the moment it changes, and reconnects if the connection
 * drops. Returns whether it is connected. `onUpdate` must be stable (use useCallback).
 */
export function useLiveAuction(auctionId: string, enabled: boolean, onUpdate: (state: AuctionState) => void) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    let socket: WebSocket;
    let retryTimer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let stopped = false;

    const connect = () => {
      const base = (API_URL || window.location.origin).replace(/^http/, "ws");
      socket = new WebSocket(`${base}/api/auctions/${auctionId}/live`);

      socket.onmessage = (event) => {
        if (stopped) return;
        failures = 0;
        setConnected(true);
        onUpdate(JSON.parse(event.data));
      };
      socket.onclose = () => {
        if (stopped) return;
        setConnected(false);
        // Wait longer after each failure, with some randomness so that all viewers
        // do not come back at the same instant after a server restart.
        const delay = Math.min(MAX_RETRY_MS, 1000 * 2 ** failures++);
        retryTimer = setTimeout(connect, delay * (0.5 + Math.random() / 2));
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      socket.close();
      setConnected(false);
    };
  }, [auctionId, enabled, onUpdate]);

  return connected;
}
