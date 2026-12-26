import { beforeAll, describe, expect, it } from "vitest";
import { createStudent, expectClose, getAuctionRow, HOUR, query, request, type Student } from "./helpers.js";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
let seller: Student;

beforeAll(async () => {
  seller = await createStudent("Seller");
});

function listCycle(changes: Record<string, string> = {}, photo: Uint8Array<ArrayBuffer> = new Uint8Array(PNG)) {
  const form = new FormData();
  const fields = {
    title: "Red Rocket", brand: "Trek", year: "2022", category: "Road", condition: "Good", basePrice: "3000", duration: "24",
    ...changes,
  };
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  form.append("photos", new Blob([photo], { type: "image/png" }), "photo.png");
  return request("POST", "/api/list-cycle", { token: seller.token, body: form });
}

describe("listing a cycle", () => {
  it("starts an auction that ends at the right time in any timezone", async () => {
    const { status, body } = await listCycle();
    expect(status).toBe(200);

    expectClose((await getAuctionRow(body.auctionId)).end_time, Date.now() + 24 * HOUR);
    const { auction } = (await request("GET", `/api/auctions/${body.auctionId}`)).body;
    expect(auction).toMatchObject({ title: "Red Rocket", currentBid: 3000, bids: 0, ended: false });
    expect(auction.endTime).toMatch(/Z$/);
    expectClose(new Date(auction.endTime), Date.now() + 24 * HOUR);
  });

  it.each([
    ["price", { basePrice: "-1" }],
    ["price", { basePrice: "10.5" }],
    ["duration", { duration: "9999" }],
    ["condition", { condition: "Shiny" }],
    ["title", { title: "  " }],
  ])("refuses a bad %s", async (_, changes) => {
    expect((await listCycle(changes)).status).toBe(400);
  });

  it("refuses files that only claim to be images", async () => {
    const before = await query("SELECT cycle_id FROM cycle");

    const { status, body } = await listCycle({}, new TextEncoder().encode("<script>alert(1)</script>"));
    expect([status, body.message]).toEqual([400, "Photos must be JPG, PNG or WebP images"]);
    expect(await query("SELECT cycle_id FROM cycle")).toHaveLength(before.length);
  });
});
