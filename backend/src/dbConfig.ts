import dotenv from "dotenv";

dotenv.config();

const host = process.env.DB_HOST || "localhost";

/** How to reach MySQL. Shared by the app, the setup script and the tests. */
export const dbConfig = {
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  // MySQL 8 may send a key to protect the password, for example after it restarts. The driver
  // refuses that by default because someone on the network could swap the key. Nobody can on
  // this computer, but a remote database should use an encrypted connection instead.
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(host),
};
