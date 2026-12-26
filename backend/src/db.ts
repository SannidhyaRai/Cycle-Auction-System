import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

// Ensure critical variables exist before attempting to connect
if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
  console.error("FATAL ERROR: Database environment variables are missing.");
  process.exit(1);
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || "", 
  database: process.env.DB_NAME,
  
  // Auction critical: dates are stored as UTC and read back as Date objects.
  // Do not enable dateStrings: it drops the timezone, so auctions end at the wrong time.
  timezone: 'Z',

  // Pooling Limits
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 50),
  queueLimit: 0,
});

// CURRENT_TIMESTAMP columns (such as bid_time) follow the session timezone, so make it UTC too.
pool.on("connection", (connection: any) => {
  connection.query("SET time_zone = '+00:00'", (error: Error | null) => {
    if (error) {
      console.error("Could not set the MySQL session timezone to UTC:", error.message);
      connection.destroy();
    }
  });
});

// Resilient Health Check with Retry Mechanism
const connectWithRetry = async (retries = 5, delay = 3000) => {
  while (retries > 0) {
    try {
      const connection = await pool.getConnection();
      console.log("✅ Successfully connected to the MySQL database.");
      connection.release();
      return; // Exit the loop on success
    } catch (error: any) {
      retries -= 1;
      console.warn(`⏳ Database not ready. Retrying in ${delay / 1000}s... (${retries} attempts left). Error: ${error.message}`);
      
      if (retries === 0) {
        console.error("❌ FATAL ERROR: Could not connect to MySQL after multiple attempts.");
        process.exit(1);
      }
      
      // Wait for the specified delay before looping again
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

export const dbReady = connectWithRetry();