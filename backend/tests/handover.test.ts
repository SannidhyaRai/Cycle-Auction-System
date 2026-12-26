import { beforeAll, describe, expect, it } from "vitest";
import {
  createAuction, createStudent, getAuctionRow, getNotifications, placeBid, request, type Student,
} from "./helpers.js";

let seller: Student, winner: Student, loser: Student, stranger: Student, admin: Student;
let auction: number;

const handover = (auctionId: number, student?: Student, method = "GET") =>
  request(method, `/api/auctions/${auctionId}/handover`, { token: student?.token });
const endAuction = (auctionId: number) =>
  request("POST", `/api/admin/auctions/${auctionId}/end`, { token: admin.token });

beforeAll(async () => {
  [seller, winner, loser, stranger, admin] = await Promise.all([
    createStudent("Seller"), createStudent("Winner"), createStudent("Loser"), createStudent("Stranger"),
    createStudent("Admin", { isAdmin: true }),
  ]);
  auction = await createAuction(seller);
  await placeBid(auction, loser, 3100);
  await placeBid(auction, winner, 3200);
  await endAuction(auction);
});

describe("contact details", () => {
  it("are shared between the winner and the seller", async () => {
    expect((await handover(auction, winner)).body).toEqual({
      role: "buyer",
      contact: { name: "Seller", email: seller.email, phone: seller.phone },
      handedOverAt: null,
    });
    expect((await handover(auction, seller)).body).toEqual({
      role: "seller",
      contact: { name: "Winner", email: winner.email, phone: winner.phone },
      handedOverAt: null,
    });
  });

  it("are refused to everyone else", async () => {
    expect((await handover(auction)).status).toBe(401);
    for (const student of [loser, stranger, admin]) {
      expect((await handover(auction, student)).status).toBe(403);
      expect((await handover(auction, student, "POST")).status).toBe(403);
    }
    expect((await getAuctionRow(auction)).handed_over_at).toBeNull();
  });

  it("are refused while the auction is running, or if nobody won", async () => {
    const running = await createAuction(seller);
    await placeBid(running, winner, 3100);
    expect((await handover(running, winner)).status).toBe(403);
    expect((await handover(running, seller)).status).toBe(403);

    const unsold = await createAuction(seller);
    await endAuction(unsold);
    expect((await handover(unsold, seller)).status).toBe(403);
  });

  it("never appear on the public auction page", async () => {
    const views = await Promise.all(
      [undefined, loser, winner].map((student) => request("GET", `/api/auctions/${auction}`, { token: student?.token })),
    );
    const text = JSON.stringify(views);

    for (const { id, email, phone } of [seller, winner, loser]) {
      for (const secret of [id, email, phone]) expect(text).not.toContain(secret);
    }
  });
});

describe("marking a cycle as handed over", () => {
  it("counts once when both press the button together, and tells the other person", async () => {
    const results = await Promise.all([winner, seller, winner, seller].map((student) => handover(auction, student, "POST")));
    expect(results.every(({ body }) => body.handedOverAt)).toBe(true);

    const notices = (await Promise.all([winner, seller].map(getNotifications))).flat();
    expect(notices.filter(({ type }) => type === "HANDED_OVER")).toHaveLength(1);
  });
});
