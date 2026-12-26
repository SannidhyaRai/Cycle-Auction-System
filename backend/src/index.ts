import { app } from "./app.js";
import { dbReady } from "./db.js";
import { PORT } from "./env.js";
import { startAuctionCloser } from "./services/auctionCloser.js";
import { startLiveUpdates } from "./services/live.js";

const server = app.listen(PORT, () => {
  console.log(`Backend API running at http://localhost:${PORT}`);
});

startLiveUpdates(server);
dbReady.then(startAuctionCloser);
