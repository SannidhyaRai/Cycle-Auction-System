import { beforeAll, describe, expect, it } from "vitest";
import { closeAuction, closeExpiredAuctions } from "../src/services/auctionCloser.js";
import {
  createAuction, createStudent, getAuctionRow, getNotifications, HOUR, placeBid, query, request, SECOND, setTimeLeft,
  type Student,
} from "./helpers.js";

let seller: Student, asha: Student, ravi: Student, admin: Student;

beforeAll(async () => {
  [seller, asha, ravi, admin] = await Promise.all([
    createStudent("Seller"), createStudent("Asha"), createStudent("Ravi"), createStudent("Admin", { isAdmin: true }),
  ]);
});

const typesFor = async (student: Student, auctionId: number) =>
  (await getNotifications(student)).filter((item) => item.auctionId === auctionId).map((item) => item.type);

describe("closing auctions", () => {
  it("makes the highest bidder the winner and tells everyone involved", async () => {
    const auction = await createAuction(seller, { title: "Red Rocket" });
    await placeBid(auction, asha, 3100);
    await placeBid(auction, ravi, 3400);
    await setTimeLeft(auction, -SECOND);

    await closeExpiredAuctions();

    const row = await getAuctionRow(auction);
    expect(row.winner_id).toBe(ravi.id);
    expect(row.ended_at).toEqual(row.end_time);
    expect(await typesFor(seller, auction)).toEqual(["AUCTION_ENDED_SELLER"]);
    expect(await typesFor(ravi, auction)).toEqual(["AUCTION_WON"]);
    expect(await typesFor(asha, auction)).toEqual(["AUCTION_LOST"]);
  });

  it("ends without a winner if nobody bid", async () => {
    const auction = await createAuction(seller, { endsIn: -SECOND });

    await closeExpiredAuctions();

    const row = await getAuctionRow(auction);
    expect(row.ended_at).not.toBeNull();
    expect(row.winner_id).toBeNull();
  });

  it("leaves running auctions open", async () => {
    const auction = await createAuction(seller, { endsIn: HOUR });

    await closeExpiredAuctions();
    expect(await closeAuction(auction)).toBeNull();
    expect((await getAuctionRow(auction)).ended_at).toBeNull();
  });

  it("closes an auction only once, even when asked several times at once", async () => {
    const auction = await createAuction(seller);
    await placeBid(auction, asha, 3100);
    await setTimeLeft(auction, -SECOND);

    const results = await Promise.all(Array.from({ length: 5 }, () => closeAuction(auction)));

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await typesFor(asha, auction)).toEqual(["AUCTION_WON"]);
  });

  it("never picks a winner who was outbid while the auction was closing", async () => {
    for (let round = 0; round < 10; round++) {
      const auction = await createAuction(seller);
      await placeBid(auction, asha, 3100);

      const [bid] = await Promise.all([
        placeBid(auction, ravi, 3200),
        request("POST", `/api/admin/auctions/${auction}/end`, { token: admin.token }),
      ]);

      const [topBid] = await query<{ bidder_id: string }>(
        "SELECT bidder_id FROM bids WHERE auction_id = ? ORDER BY amount DESC LIMIT 1",
        [auction],
      );
      expect((await getAuctionRow(auction)).winner_id).toBe(topBid.bidder_id);
      expect(topBid.bidder_id).toBe(bid.status === 200 ? ravi.id : asha.id);
    }
  });

  it("lets admins end an auction early, but not twice", async () => {
    const auction = await createAuction(seller);
    await placeBid(auction, asha, 3100);
    const end = () => request("POST", `/api/admin/auctions/${auction}/end`, { token: admin.token });

    expect((await end()).body.auction.winner.name).toBe("Asha");
    expect((await end()).status).toBe(400);
    expect((await placeBid(auction, ravi, 5000)).status).toBe(400);
  });
});
