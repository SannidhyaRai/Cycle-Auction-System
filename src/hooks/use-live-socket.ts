import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";

const MAX_RETRY_MS = 30_000;
// Sent by the backend when retrying cannot help: not logged in, or nothing there.
const PERMANENT_CLOSE_CODES = [4401, 4404];

/**
 * Receives new state from the backend the moment it changes, and reconnects if the
 * connection drops. Returns whether it is connected.
 *
 * Pass a null path to stay disconnected. `onMessage` must be stable (use useCallback).
 * `token` is sent first on connections that need a login.
 */
export function useLiveSocket<State>(path: string | null, onMessage: (state: State) => void, token?: string) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!path) return;

    let socket: WebSocket;
    let retryTimer: ReturnType<typeof setTimeout>;
    let failures = 0;
    let stopped = false;

    const connect = () => {
      const base = (API_URL || window.location.origin).replace(/^http/, "ws");
      socket = new WebSocket(base + path);

      socket.onopen = () => {
        if (token) socket.send(token);
      };
      socket.onmessage = (event) => {
        if (stopped) return;
        failures = 0;
        setConnected(true);
        onMessage(JSON.parse(event.data));
      };
      socket.onclose = (event) => {
        if (stopped) return;
        setConnected(false);
        if (PERMANENT_CLOSE_CODES.includes(event.code)) return;
        // Wait longer after each failure, with some randomness so that all clients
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
  }, [path, token, onMessage]);

  return connected;
}
