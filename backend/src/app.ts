import express from "express";
import { TRUST_PROXY } from "./env.js";
import { errorHandler } from "./middleware/errors.js";
import { corsPolicy, securityHeaders } from "./middleware/security.js";
import { UPLOAD_DIR } from "./middleware/uploads.js";
import { accountRoutes } from "./routes/accounts.js";
import { adminRoutes } from "./routes/admin.js";
import { auctionRoutes } from "./routes/auctions.js";
import { notificationRoutes } from "./routes/notifications.js";

/** The API. index.ts starts it, and the tests load it on their own. */
export const app = express();

app.set("trust proxy", TRUST_PROXY);
app.use(securityHeaders);
app.use(corsPolicy);
app.use(express.json());

app.use("/uploads", express.static(UPLOAD_DIR, { index: false }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});
app.use("/api", accountRoutes);
app.use("/api", auctionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

app.use(errorHandler);
