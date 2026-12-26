import { app } from "./app.js";
import { startAuctionCloser } from "./auctionCloser.js";
import { dbReady } from "./db.js";
import { PORT } from "./env.js";
import { startLiveUpdates } from "./live.js";

const server = app.listen(PORT, () => {
  console.log(`Backend API running at http://localhost:${PORT}`);
});

startLiveUpdates(server);
dbReady.then(startAuctionCloser);
