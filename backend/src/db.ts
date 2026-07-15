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
  password: process.env.DB_PASSWORD || "", // Assuming empty is allowed for local dev
  database: process.env.DB_NAME,
  
  // Auction Critical: Standardize Timezones
  timezone: 'Z',
  dateStrings: true,

  // Pooling Limits
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 50),
  queueLimit: 0,
});

// Immediate Health Check on Startup
pool.getConnection()
  .then(connection => {
    console.log("✅ Successfully connected to the MySQL database.");
    connection.release();
  })
  .catch(error => {
    console.error("❌ Failed to connect to the MySQL database:", error.message);
    process.exit(1);
  });