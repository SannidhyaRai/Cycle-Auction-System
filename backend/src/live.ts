import { IncomingMessage, Server } from "http";
import { Duplex } from "stream";
import { WebSocket, WebSocketServer } from "ws";
import { getAuctionDetail } from "./auctions.js";
import { isAllowedOrigin } from "./security.js";
import { idSchema } from "./validation.js";

/**
 * Live auction updates over WebSockets.
 *
 * Everyone viewing an auction connects to /api/auctions/:id/live and is sent its full
 * public state: once on joining, then after every bid and when it ends. Viewers never
 * send anything. Bids go through the normal API, which handles login and locking.
 *
 * Viewers are tracked in memory, so this supports one backend process. Running several
 * would need something like Redis to pass updates between them.
 */
type Room = { viewers: Set<WebSocket>; waiting: Set<WebSocket>; sending: boolean };

const LIVE_PATH = /^\/api\/auctions\/([^/]+)\/live$/;
const MAX_VIEWERS = 2000;
const HEARTBEAT_MS = 30_000;

const rooms = new Map<number, Room>();
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

/** Sends the auction's latest state to everyone viewing it. */
export function publishAuction(auctionId: number) {
  const room = rooms.get(auctionId);
  if (!room) return;

  room.viewers.forEach((viewer) => room.waiting.add(viewer));
  void sendUpdates(auctionId, room);
}

/**
 * Loads and sends one state at a time per auction. That way an older state can never
 * arrive after a newer one, and a burst of bids needs only a few database reads.
 */
async function sendUpdates(auctionId: number, room: Room) {
  if (room.sending) return; // The running loop picks up anyone added to `waiting`
  room.sending = true;

  try {
    while (room.waiting.size > 0) {
      const recipients = room.waiting;
      room.waiting = new Set();

      const detail = await getAuctionDetail(auctionId);
      if (!detail) {
        recipients.forEach((viewer) => viewer.close(4404, "Auction not found"));
        continue;
      }

      const { ownerId: _private, ...publicState } = detail;
      const message = JSON.stringify(publicState);
      recipients.forEach((viewer) => {
        if (viewer.readyState === WebSocket.OPEN) viewer.send(message);
      });
    }
  } catch (error) {
    // Not fatal: pages also refresh themselves every so often.
    console.error(`[LIVE] Could not send auction ${auctionId}:`, error);
  } finally {
    room.sending = false;
  }
}

function addViewer(auctionId: number, viewer: WebSocket) {
  const room = rooms.get(auctionId) ?? { viewers: new Set(), waiting: new Set(), sending: false };
  rooms.set(auctionId, room);
  room.viewers.add(viewer);

  viewer.on("message", () => viewer.close(1008, "This connection is read-only"));
  viewer.on("error", () => viewer.terminate());
  viewer.on("close", () => {
    room.viewers.delete(viewer);
    room.waiting.delete(viewer);
    if (room.viewers.size === 0 && rooms.get(auctionId) === room) rooms.delete(auctionId);
  });

  room.waiting.add(viewer);
  void sendUpdates(auctionId, room);
}

function refuse(socket: Duplex, status: string) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer) {
  socket.on("error", () => socket.destroy());

  const match = LIVE_PATH.exec((req.url ?? "").split("?")[0]);
  const auctionId = idSchema.safeParse(match?.[1]);

  if (!match || !auctionId.success) return refuse(socket, "404 Not Found");
  // Browsers do not apply CORS to WebSockets, so check the origin here.
  if (req.headers.origin && !isAllowedOrigin(req.headers.origin)) return refuse(socket, "403 Forbidden");
  if (wss.clients.size >= MAX_VIEWERS) return refuse(socket, "503 Service Unavailable");

  wss.handleUpgrade(req, socket, head, (viewer) => addViewer(auctionId.data, viewer));
}

/** Drops viewers that vanished without closing, and stops proxies closing quiet connections. */
function startHeartbeat() {
  const unanswered = new WeakSet<WebSocket>();

  setInterval(() => {
    wss.clients.forEach((viewer) => {
      if (unanswered.has(viewer)) return viewer.terminate();
      unanswered.add(viewer);
      viewer.once("pong", () => unanswered.delete(viewer));
      viewer.ping();
    });
  }, HEARTBEAT_MS).unref();
}

export function startLiveUpdates(server: Server) {
  server.on("upgrade", handleUpgrade);
  startHeartbeat();
}
