import cors from "cors";
import { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { FRONTEND_ORIGINS } from "../env.js";

const MINUTE = 60_000;
const LOCALHOST = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Only the frontend may call the API from a browser. Without FRONTEND_URL, only localhost may. */
export const isAllowedOrigin = (origin: string) =>
  FRONTEND_ORIGINS.length > 0 ? FRONTEND_ORIGINS.includes(origin) : LOCALHOST.test(origin);

export const corsPolicy = cors({
  origin: (origin, callback) => callback(null, origin !== undefined && isAllowedOrigin(origin)),
});

// The frontend shows uploaded photos from another origin, which helmet blocks by default.
export const securityHeaders = helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } });

const sharedOptions = { standardHeaders: "draft-8", legacyHeaders: false } as const;
const clientIp = (req: Request) => ipKeyGenerator(req.ip ?? "");

/**
 * Failed logins only. Students on campus Wi-Fi often share one IP address, so the strict
 * limit is per account, with a looser one per address against guessing across accounts.
 */
export const loginLimiters = [
  rateLimit({
    ...sharedOptions,
    windowMs: 15 * MINUTE,
    limit: 100,
    skipSuccessfulRequests: true,
    keyGenerator: clientIp,
    message: { message: "Too many failed logins from this network. Try again in 15 minutes." },
  }),
  rateLimit({
    ...sharedOptions,
    windowMs: 15 * MINUTE,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const email = String(req.body?.email ?? "").trim().toLowerCase().slice(0, 100);
      return `${clientIp(req)}|${email}`;
    },
    message: { message: "Too many failed logins for this account. Try again in 15 minutes." },
  }),
];

export const registerLimiter = rateLimit({
  ...sharedOptions,
  windowMs: 60 * MINUTE,
  limit: 50,
  keyGenerator: clientIp,
  message: { message: "Too many sign-ups from this network. Try again in an hour." },
});
