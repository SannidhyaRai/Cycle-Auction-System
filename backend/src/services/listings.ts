import { z } from "zod";
import { execute, transaction } from "../db.js";
import { deleteImages, saveImages } from "../middleware/uploads.js";
import { listingSchema } from "../validation.js";

const HOUR = 60 * 60 * 1000;

/** Saves a cycle with its photos and starts its auction. */
export async function createListing(
  sellerId: string,
  listing: z.infer<typeof listingSchema>,
  files: { buffer: Buffer }[],
) {
  const photoUrls = await saveImages(files);

  try {
    return await transaction(async (connection) => {
      const { insertId: cycleId } = await execute(
        connection,
        `INSERT INTO cycle (title, brand, model, category, cycle_condition, model_year, colour, gear_count,
                            brake_type, frame_size, weight, description, owner_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          listing.title,
          listing.brand,
          listing.model,
          listing.category,
          listing.condition,
          listing.year,
          listing.color,
          listing.gears,
          listing.brakes,
          listing.wheel,
          listing.weight,
          listing.description,
          sellerId,
        ],
      );

      for (const url of photoUrls) {
        await execute(connection, "INSERT INTO cycle_photos (cycle_id, photo_url) VALUES (?, ?)", [cycleId, url]);
      }

      const now = new Date();
      const { insertId: auctionId } = await execute(
        connection,
        "INSERT INTO auction (start_time, end_time, current_bid, min_bid, cycle_id) VALUES (?, ?, ?, ?, ?)",
        [now, new Date(now.getTime() + listing.duration * HOUR), listing.basePrice, listing.basePrice, cycleId],
      );
      return { auctionId, cycleId };
    });
  } catch (error) {
    await deleteImages(photoUrls);
    throw error;
  }
}
