import dotenv from "dotenv";

dotenv.config();

// This value used to be a fallback in the public source code, so it is not a secret.
const LEAKED_DEFAULT_SECRET = "cyclehub-secret-key-change-in-production";
const MIN_SECRET_LENGTH = 32;

function requireJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret || secret.length < MIN_SECRET_LENGTH || secret === LEAKED_DEFAULT_SECRET) {
    console.error(
      `FATAL ERROR: JWT_SECRET must be set to a private value of at least ${MIN_SECRET_LENGTH} characters.\n` +
        `Generate one with: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`,
    );
    process.exit(1);
  }

  return secret;
}

export const JWT_SECRET = requireJwtSecret();

export const PORT = Number(process.env.PORT || 4000);

/** Addresses the frontend is served from, comma-separated, e.g. https://cyclehub.vercel.app */
export const FRONTEND_ORIGINS = (process.env.FRONTEND_URL ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

/**
 * How many proxies sit in front of the backend: 0 locally, 1 on hosts such as Render.
 * If it is too low, all visitors seem to share one address and one rate limit.
 * If it is too high, visitors can fake their address to avoid the limits.
 */
export const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0);

if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0) {
  console.error("FATAL ERROR: TRUST_PROXY must be a whole number, such as 0 or 1.");
  process.exit(1);
}
