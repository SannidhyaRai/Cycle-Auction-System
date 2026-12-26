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
