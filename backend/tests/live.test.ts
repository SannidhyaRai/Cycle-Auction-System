import { beforeAll, describe, expect, it } from "vitest";
import {
  connect, createAuction, createStudent, eventually, getNotifications, placeBid, request, type Student,
} from "./helpers.js";

type AuctionMessage = { auction: { currentBid: number; bids: number; winnerName: string | null } };
type InboxMessage = { unreadCount: number; latest: { type: string; message: string } | null };

let seller: Student, asha: Student, ravi: Student, admin: Student;

beforeAll(async () => {
  [seller, asha, ravi, admin] = await Promise.all([
    createStudent("Seller"), createStudent("Asha"), createStudent("Ravi"), createStudent("Admin", { isAdmin: true }),
  ]);
});

describe("live auction page", () => {
  it("shows bids and the result to everyone watching", async () => {
    const auction = await createAuction(seller);
    const viewers = [1, 2, 3].map(() => connect<AuctionMessage>(`/api/auctions/${auction}/live`));
    await eventually(() => viewers.forEach(({ messages }) => expect(messages).toHaveLength(1)));

    await placeBid(auction, asha, 3100);
    await eventually(() => viewers.forEach(({ messages }) => expect(messages.at(-1)?.auction.currentBid).toBe(3100)));

    await request("POST", `/api/admin/auctions/${auction}/end`, { token: admin.token });
    await eventually(() => viewers.forEach(({ messages }) => expect(messages.at(-1)?.auction.winnerName).toBe("Asha")));

    const received = JSON.stringify(viewers.map(({ messages }) => messages));
    for (const { id, email } of [seller, asha]) {
      expect(received).not.toContain(id);
      expect(received).not.toContain(email);
    }
  });

  it("never goes back in time during a rush of bids", async () => {
    const auction = await createAuction(seller);
    const viewer = connect<AuctionMessage>(`/api/auctions/${auction}/live`);
    await eventually(() => expect(viewer.messages).toHaveLength(1));

    await Promise.all(Array.from({ length: 30 }, (_, i) => placeBid(auction, i % 2 ? asha : ravi, 3100 + i * 100)));

    await eventually(() => expect(viewer.messages.at(-1)?.auction.currentBid).toBe(6000));
    const counts = viewer.messages.map(({ auction }) => auction.bids);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
  });

  it("refuses other websites and unknown auctions", async () => {
    const auction = await createAuction(seller);
    const otherSite = connect(`/api/auctions/${auction}/live`, { from: "https://evil.example" });
    const unknown = connect("/api/auctions/999999/live");

    await eventually(() => {
      expect(otherSite.refusedWith).toBe(403);
      expect(unknown.closeCode).toBe(4404);
    });
  });
});

describe("outbid notifications", () => {
  it("reach only the student who was outbid, straight away", async () => {
    const auction = await createAuction(seller, { title: "Red Rocket" });
    const [ashasInbox, ravisInbox] = [asha, ravi].map(({ token }) => connect<InboxMessage>("/api/notifications/live", { token }));
    await eventually(() => [ashasInbox, ravisInbox].forEach(({ messages }) => expect(messages).toHaveLength(1)));
    const alreadyUnread = ashasInbox.messages[0].unreadCount;

    await placeBid(auction, asha, 3100);
    await placeBid(auction, asha, 3200); // Raising your own bid is not news
    await placeBid(auction, ravi, 3300);

    await eventually(() => expect(ashasInbox.messages.at(-1)?.unreadCount).toBe(alreadyUnread + 1));
    expect(ashasInbox.messages.at(-1)?.latest).toMatchObject({
      type: "OUTBID",
      message: "Red Rocket is now at ₹3,300. Bid again to get back in front.",
    });
    expect(ravisInbox.messages).toHaveLength(1);
  });

  it("keep one unread notice per auction, and clear it when back in front", async () => {
    const auction = await createAuction(seller);
    const unread = async (student: Student) =>
      (await getNotifications(student)).filter((item) => item.auctionId === auction && !item.isRead);

    for (const [i, bidder] of [asha, ravi, asha, ravi, asha].entries()) await placeBid(auction, bidder, 3100 + i * 100);

    expect(await unread(asha)).toHaveLength(0);
    expect((await unread(ravi)).map(({ message }) => message)).toEqual([expect.stringContaining("₹3,500")]);
  });

  it("cannot be read with a missing or forged token", async () => {
    const forged = connect("/api/notifications/live", { token: "not.a.token" });
    await eventually(() => expect(forged.closeCode).toBe(4401));
    expect(forged.messages).toHaveLength(0);
    expect((await request("GET", "/api/notifications")).status).toBe(401);
  });

  it("cannot be marked as read by someone else", async () => {
    const auction = await createAuction(seller);
    await placeBid(auction, asha, 3100);
    await placeBid(auction, ravi, 3200);
    const isRead = async () => (await getNotifications(asha)).find((item) => item.auctionId === auction)?.isRead;
    const { id } = (await getNotifications(asha)).find((item) => item.auctionId === auction)!;

    await request("PATCH", `/api/notifications/${id}/read`, { token: ravi.token });
    expect(await isRead()).toBe(false);
    await request("PATCH", `/api/notifications/${id}/read`, { token: asha.token });
    expect(await isRead()).toBe(true);
  });
});
