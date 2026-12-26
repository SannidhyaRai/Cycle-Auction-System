import { IncomingMessage, Server } from "http";
import { Duplex } from "stream";
import { WebSocket, WebSocketServer } from "ws";
import { verifyToken } from "../middleware/auth.js";
import { isAllowedOrigin } from "../middleware/security.js";
import { idSchema } from "../validation.js";
import { getAuctionDetail } from "./auctions.js";
import { getUnread } from "./notifications.js";

/**
 * Live updates over WebSockets.
 *
 * - /api/auctions/:id/live is public and sends an auction's state to everyone viewing it.
 * - /api/notifications/live is private and sends a student their unread notifications.
 *   Browsers cannot set headers on a WebSocket, and a token in the URL would end up in
 *   server logs, so the client sends its login token as the first message instead.
 *
 * Each connection is sent the current state on joining, then again after every change.
 * Clients never change anything here: bids go through the normal API.
 *
 * Connections are tracked in memory, so this supports one backend process. Running several
 * would need something like Redis to pass updates between them.
 */
type Room = {
  members: Set<WebSocket>;
  waiting: Set<WebSocket>;
  sending: boolean;
  load: () => Promise<unknown>;
};

const AUCTION_PATH = /^\/api\/auctions\/([^/]+)\/live$/;
const NOTIFICATIONS_PATH = "/api/notifications/live";
const MAX_CONNECTIONS = 2000;
const HEARTBEAT_MS = 30_000;
const LOGIN_TIMEOUT_MS = 5000;

const rooms = new Map<string, Room>();
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });

const auctionRoom = (auctionId: number) => `auction:${auctionId}`;
const studentRoom = (studentId: string) => `student:${studentId}`;

/** Sends the auction's latest state to everyone viewing it. */
export const publishAuction = (auctionId: number) => publish(auctionRoom(auctionId));

/** Sends a student's unread notifications to every tab they have open. */
export const publishUnread = (studentId: string) => publish(studentRoom(studentId));

function publish(name: string) {
  const room = rooms.get(name);
  if (!room) return;

  room.members.forEach((member) => room.waiting.add(member));
  void sendUpdates(name, room);
}

/**
 * Loads and sends one state at a time per room. That way an older state can never arrive
 * after a newer one, and a burst of changes needs only a few database reads.
 */
async function sendUpdates(name: string, room: Room) {
  if (room.sending) return; // The running loop picks up anyone added to `waiting`
  room.sending = true;

  try {
    while (room.waiting.size > 0) {
      const recipients = room.waiting;
      room.waiting = new Set();

      const state = await room.load();
      if (!state) {
        recipients.forEach((member) => member.close(4404, "Not found"));
        continue;
      }

      const message = JSON.stringify(state);
      recipients.forEach((member) => {
        if (member.readyState === WebSocket.OPEN) member.send(message);
      });
    }
  } catch (error) {
    // Not fatal: pages also refresh themselves every so often.
    console.error(`[LIVE] Could not send ${name}:`, error);
  } finally {
    room.sending = false;
  }
}

function join(name: string, member: WebSocket, load: Room["load"]) {
  if (member.readyState !== WebSocket.OPEN) return;

  const room = rooms.get(name) ?? { members: new Set(), waiting: new Set(), sending: false, load };
  rooms.set(name, room);
  room.members.add(member);

  member.on("message", () => member.close(1008, "This connection is read-only"));
  member.on("close", () => {
    room.members.delete(member);
    room.waiting.delete(member);
    if (room.members.size === 0 && rooms.get(name) === room) rooms.delete(name);
  });

  room.waiting.add(member);
  void sendUpdates(name, room);
}

function joinAuction(auctionId: number, member: WebSocket) {
  join(auctionRoom(auctionId), member, async () => {
    const detail = await getAuctionDetail(auctionId);
    if (!detail) return null;

    const { ownerId: _owner, winnerId: _winner, ...publicState } = detail;
    return publicState;
  });
}

function joinNotifications(member: WebSocket) {
  const refuseLogin = () => member.close(4401, "Please log in");
  const timeout = setTimeout(refuseLogin, LOGIN_TIMEOUT_MS);
  member.once("close", () => clearTimeout(timeout));

  member.once("message", (token) => {
    clearTimeout(timeout);
    const login = verifyToken(token.toString());
    if (!login) return refuseLogin();

    join(studentRoom(login.studentId), member, () => getUnread(login.studentId));
  });
}

function refuse(socket: Duplex, status: string) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer) {
  socket.on("error", () => socket.destroy());

  const path = (req.url ?? "").split("?")[0];
  const auctionId = idSchema.safeParse(AUCTION_PATH.exec(path)?.[1]);

  if (!auctionId.success && path !== NOTIFICATIONS_PATH) return refuse(socket, "404 Not Found");
  // Browsers do not apply CORS to WebSockets, so check the origin here.
  if (req.headers.origin && !isAllowedOrigin(req.headers.origin)) return refuse(socket, "403 Forbidden");
  if (wss.clients.size >= MAX_CONNECTIONS) return refuse(socket, "503 Service Unavailable");

  wss.handleUpgrade(req, socket, head, (member) => {
    member.on("error", () => member.terminate());
    if (auctionId.success) joinAuction(auctionId.data, member);
    else joinNotifications(member);
  });
}

/** Drops clients that vanished without closing, and stops proxies closing quiet connections. */
function startHeartbeat() {
  const unanswered = new WeakSet<WebSocket>();

  setInterval(() => {
    wss.clients.forEach((client) => {
      if (unanswered.has(client)) return client.terminate();
      unanswered.add(client);
      client.once("pong", () => unanswered.delete(client));
      client.ping();
    });
  }, HEARTBEAT_MS).unref();
}

export function startLiveUpdates(server: Server) {
  server.on("upgrade", handleUpgrade);
  startHeartbeat();
}
