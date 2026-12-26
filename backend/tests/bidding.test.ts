import { beforeAll, describe, expect, it } from "vitest";
import {
  createAuction, createStudent, expectClose, getAuctionRow, HOUR, MINUTE, placeBid, query, request, SECOND, setTimeLeft,
  type Student,
} from "./helpers.js";

let seller: Student, asha: Student, ravi: Student;

beforeAll(async () => {
  [seller, asha, ravi] = await Promise.all([createStudent("Seller"), createStudent("Asha"), createStudent("Ravi")]);
});

describe("bidding rules", () => {
  it("accepts a bid of at least ₹100 more than the current one", async () => {
    const auction = await createAuction(seller);

    expect((await placeBid(auction, asha, 3099)).body.message).toBe("Bid must be at least ₹3,100");
    expect((await placeBid(auction, asha, 3100)).status).toBe(200);
    expect((await placeBid(auction, ravi, 3199)).status).toBe(400);
    expect((await placeBid(auction, ravi, 3200)).status).toBe(200);
    expect(Number((await getAuctionRow(auction)).current_bid)).toBe(3200);
  });

  it.each([-5, 0, 3500.5, 1_000_000, "3500", null, { gt: 0 }])("refuses %j as an amount", async (amount) => {
    const auction = await createAuction(seller);

    expect((await placeBid(auction, asha, amount)).status).toBe(400);
    expect(Number((await getAuctionRow(auction)).current_bid)).toBe(3000);
  });

  it("does not let sellers bid on their own cycle", async () => {
    expect((await placeBid(await createAuction(seller), seller, 5000)).status).toBe(403);
  });

  it("needs a login and a real auction", async () => {
    const auction = await createAuction(seller);

    expect((await request("POST", `/api/auctions/${auction}/bids`, { body: { amount: 5000 } })).status).toBe(401);
    expect((await placeBid(999_999, asha, 5000)).status).toBe(404);
  });

  it("refuses bids after the end, even before the winner has been picked", async () => {
    const auction = await createAuction(seller, { endsIn: -SECOND });

    const { status, body } = await placeBid(auction, asha, 5000);
    expect([status, body.message]).toEqual([400, "This auction has already ended"]);
  });
});

describe("simultaneous bids", () => {
  it("accepts only one of several identical bids", async () => {
    const auction = await createAuction(seller);

    const results = await Promise.all([asha, ravi, asha, ravi].map((bidder) => placeBid(auction, bidder, 3100)));

    expect(results.map(({ status }) => status).sort()).toEqual([200, 400, 400, 400]);
    expect(await query("SELECT * FROM bids WHERE auction_id = ?", [auction])).toHaveLength(1);
  });

  it("keeps every accepted bid at least ₹100 above the one before it", async () => {
    const auction = await createAuction(seller);
    const amounts = Array.from({ length: 40 }, (_, i) => 3100 + ((i * 7) % 40) * 50);

    await Promise.all(amounts.map((amount, i) => placeBid(auction, i % 2 ? asha : ravi, amount)));

    const bids = await query<{ amount: string }>("SELECT amount FROM bids WHERE auction_id = ? ORDER BY bid_id", [auction]);
    const accepted = bids.map((bid) => Number(bid.amount));
    accepted.reduce((previous, amount) => {
      expect(amount).toBeGreaterThanOrEqual(previous + 100);
      return amount;
    }, 3000);
    expect(accepted.at(-1)).toBe(Math.max(...amounts));
    expect(Number((await getAuctionRow(auction)).current_bid)).toBe(accepted.at(-1));
  });
});

describe("late bids", () => {
  it("leave the end alone when there is plenty of time", async () => {
    for (const endsIn of [6 * HOUR, 3 * MINUTE]) {
      const auction = await createAuction(seller, { endsIn });
      const before = (await getAuctionRow(auction)).end_time;

      expect((await placeBid(auction, asha, 3100)).status).toBe(200);
      expect((await getAuctionRow(auction)).end_time).toEqual(before);
    }
  });

  it("reset the timer to 2 minutes, every time", async () => {
    const auction = await createAuction(seller, { endsIn: MINUTE });
    await placeBid(auction, asha, 3100);
    expectClose((await getAuctionRow(auction)).end_time, Date.now() + 2 * MINUTE);

    await setTimeLeft(auction, 5 * SECOND);
    await placeBid(auction, ravi, 3200);
    expectClose((await getAuctionRow(auction)).end_time, Date.now() + 2 * MINUTE);
  });

  it("do not extend the auction if they are refused", async () => {
    const auction = await createAuction(seller, { endsIn: MINUTE });
    const before = (await getAuctionRow(auction)).end_time;

    await placeBid(auction, asha, 3050);
    await placeBid(auction, seller, 9000);
    expect((await getAuctionRow(auction)).end_time).toEqual(before);
  });

  it("do not add up when many arrive at once", async () => {
    const auction = await createAuction(seller, { endsIn: 10 * SECOND });

    await Promise.all(Array.from({ length: 20 }, (_, i) => placeBid(auction, i % 2 ? asha : ravi, 3100 + i * 100)));
    expectClose((await getAuctionRow(auction)).end_time, Date.now() + 2 * MINUTE);
  });
});
