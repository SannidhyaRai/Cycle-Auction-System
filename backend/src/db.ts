import mysql, { type Pool, type PoolConnection, type ResultSetHeader } from "mysql2/promise";
import { dbConfig } from "./dbConfig.js";

// Ensure critical variables exist before attempting to connect
if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
  console.error("FATAL ERROR: Database environment variables are missing.");
  process.exit(1);
}

export const pool = mysql.createPool({
  ...dbConfig,
  database: process.env.DB_NAME,

  // Auction critical: dates are stored as UTC and read back as Date objects.
  // Do not enable dateStrings: it drops the timezone, so auctions end at the wrong time.
  timezone: "Z",

  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 50),
  queueLimit: 0,
});

// CURRENT_TIMESTAMP columns (such as bid_time) follow the session timezone, so make it UTC too.
// The event hands over the driver's callback-style connection, whatever its type says.
pool.on("connection", (connection) => {
  const raw = connection as unknown as {
    query(sql: string, callback: (error: Error | null) => void): void;
    destroy(): void;
  };
  raw.query("SET time_zone = '+00:00'", (error) => {
    if (error) {
      console.error("Could not set the MySQL session timezone to UTC:", error.message);
      raw.destroy();
    }
  });
});

/** The pool, or one connection when the query is part of a transaction. */
export type Database = Pool | PoolConnection;

/** Runs a SELECT. `Row` describes the selected columns. Decimals and sums arrive as strings. */
export async function query<Row>(db: Database, sql: string, params: unknown[] = []) {
  const [rows] = await db.query(sql, params);
  return rows as Row[];
}

/** Runs an INSERT, UPDATE or DELETE. */
export async function execute(db: Database, sql: string, params: unknown[] = []) {
  const [result] = await db.query(sql, params);
  return result as ResultSetHeader;
}

/** Saves everything `run` does, or nothing at all if it throws. */
export async function transaction<Result>(run: (connection: PoolConnection) => Promise<Result>) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await run(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function connectWithRetry(retries = 5, delay = 3000) {
  for (let left = retries - 1; ; left--) {
    try {
      (await pool.getConnection()).release();
      console.log("✅ Successfully connected to the MySQL database.");
      return;
    } catch (error) {
      const reason = error instanceof Error ? error.message : error;
      if (left === 0) {
        console.error("❌ FATAL ERROR: Could not connect to MySQL after multiple attempts.", reason);
        process.exit(1);
      }
      console.warn(`⏳ Database not ready. Retrying in ${delay / 1000}s... (${left} attempts left). Error: ${reason}`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export const dbReady = connectWithRetry();
