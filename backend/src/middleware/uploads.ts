import { randomUUID } from "crypto";
import fs from "fs/promises";
import multer from "multer";
import path from "path";
import { HttpError } from "./errors.js";

export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
export const MAX_PHOTOS = 6;

// Files stay in memory until their contents are checked, so nothing unsafe reaches the disk.
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_PHOTOS },
});

/** Identifies an image by its first bytes. The browser's file name and type can be faked. */
function detectExtension(data: Buffer): ".jpg" | ".png" | ".webp" | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return ".webp";
  return null;
}

/** Checks every file, then saves them all. Returns their URLs in the same order. */
export async function saveImages(files: { buffer: Buffer }[]): Promise<string[]> {
  const images = files.map(({ buffer }) => {
    const extension = detectExtension(buffer);
    if (!extension) throw new HttpError(400, "Photos must be JPG, PNG or WebP images");
    return { buffer, url: `/uploads/cycle-${randomUUID()}${extension}` };
  });

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  try {
    for (const { buffer, url } of images) {
      await fs.writeFile(path.join(UPLOAD_DIR, path.basename(url)), buffer);
    }
  } catch (error) {
    await deleteImages(images.map(({ url }) => url));
    throw error;
  }

  return images.map(({ url }) => url);
}

export async function deleteImages(urls: string[]) {
  await Promise.all(urls.map((url) => fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true })));
}
