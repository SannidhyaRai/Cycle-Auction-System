import { once } from "events";
import { Server } from "http";
import { AddressInfo } from "net";
import { afterAll, beforeAll, expect, vi } from "vitest";
import { WebSocket } from "ws";
import { app } from "../src/app.js";
import { generateToken } from "../src/middleware/auth.js";
import { pool } from "../src/db.js";
import { startLiveUpdates } from "../src/services/live.js";

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;

/** Every test file that imports this gets its own running API. */
let server: Server;
const origin = () => `localhost:${(server.address() as AddressInfo).port}`;

beforeAll(async () => {
  server = app.listen(0);
  await once(server, "listening");
  startLiveUpdates(server);
});

afterAll(async () => {
  server.closeAllConnections();
  server.close();
  await pool.end();
});

export async function request(method: string, path: string, options: { token?: string; body?: unknown } = {}) {
  const { token, body } = options;
  const isForm = body instanceof FormData;
  const response = await fetch(`http://${origin()}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && !isForm && { "Content-Type": "application/json" }),
    },
    body: isForm || body === undefined ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

export async function query<Row>(sql: string, params: unknown[] = []) {
  const [rows] = await pool.query(sql, params);
  return rows as Row[];
}

async function insert(sql: string, params: unknown[]) {
  const [result] = await pool.query(sql, params);
  return (result as unknown as { insertId: number }).insertId;
}

export type Student = { id: string; name: string; email: string; phone: string; token: string };
let studentCount = 0;

export async function createStudent(name: string, { isAdmin = false } = {}): Promise<Student> {
  const id = `${Date.now() % 1e9}${++studentCount}`;
  const student = { id, name, email: `${name}.${id}@snu.edu.in`.toLowerCase(), phone: `+91 ${id}` };
  await pool.query(
    "INSERT INTO student (student_id, name, email, contact_number, password_hash, is_admin) VALUES (?, ?, ?, ?, 'unused', ?)",
    [id, name, student.email, student.phone, isAdmin],
  );
  return { ...student, token: generateToken(id, isAdmin ? "admin" : "student") };
}

/** An auction starting at ₹3,000. */
export async function createAuction(seller: Student, { title = "Test Bike", endsIn = 12 * HOUR } = {}) {
  const cycleId = await insert("INSERT INTO cycle (title, brand, owner_id) VALUES (?, 'Hero', ?)", [title, seller.id]);
  return insert(
    "INSERT INTO auction (start_time, end_time, current_bid, min_bid, cycle_id) VALUES (?, ?, 3000, 3000, ?)",
    [new Date(), new Date(Date.now() + endsIn), cycleId],
  );
}

export const setTimeLeft = (auctionId: number, ms: number) =>
  pool.query("UPDATE auction SET end_time = ? WHERE auction_id = ?", [new Date(Date.now() + ms), auctionId]);

type AuctionRow = {
  current_bid: string;
  end_time: Date;
  ended_at: Date | null;
  winner_id: string | null;
  handed_over_at: Date | null;
};

export const getAuctionRow = async (auctionId: number) =>
  (await query<AuctionRow>("SELECT * FROM auction WHERE auction_id = ?", [auctionId]))[0];

export const placeBid = (auctionId: number, bidder: Student, amount: unknown) =>
  request("POST", `/api/auctions/${auctionId}/bids`, { token: bidder.token, body: { amount } });

type NotificationItem = { id: number; type: string; title: string; message: string; isRead: boolean; auctionId: number };

export async function getNotifications(student: Student): Promise<NotificationItem[]> {
  return (await request("GET", "/api/notifications", { token: student.token })).body.notifications;
}

/** Connects like a browser would, and collects every message. */
export function connect<Message>(path: string, { token, from }: { token?: string; from?: string } = {}) {
  const socket = new WebSocket(`ws://${origin()}${path}`, { origin: from });
  const connection = { socket, messages: [] as Message[], closeCode: 0, refusedWith: 0 };

  socket.on("open", () => token !== undefined && socket.send(token));
  socket.on("message", (data) => connection.messages.push(JSON.parse(data.toString())));
  socket.on("close", (code) => (connection.closeCode = code));
  socket.on("unexpected-response", (_, response) => {
    connection.refusedWith = response.statusCode ?? 0;
    socket.terminate();
  });
  socket.on("error", () => {}); // Reported through closeCode and refusedWith
  return connection;
}

/** Retries until the assertions pass, for things that arrive a moment later. */
export const eventually = (check: () => void | Promise<void>) => vi.waitFor(check, { timeout: 3000, interval: 10 });

export function expectClose(actual: Date, expected: number, tolerance = 1500) {
  expect(Math.abs(actual.getTime() - expected)).toBeLessThan(tolerance);
}
