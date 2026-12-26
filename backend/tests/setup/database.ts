import { execSync } from "child_process";
import mysql from "mysql2/promise";
import { dbConfig } from "../../src/dbConfig.js";

/** Rebuilds the test database from the real migration files before every run. */
export default async function setup() {
  const name = process.env.TEST_DB_NAME || "cyclehub_test";

  // This database gets deleted, so never accept one that might hold real data.
  if (!/^\w+_test$/.test(name)) {
    throw new Error(`Refusing to run tests on "${name}": the name of a test database must end in "_test".`);
  }

  const connection = await mysql.createConnection(dbConfig);
  try {
    await connection.query(`DROP DATABASE IF EXISTS \`${name}\``);
  } catch (error) {
    throw new Error(`Cannot create the test database "${name}". See "Tests" in the README.`, { cause: error });
  } finally {
    await connection.end();
  }

  const output = execSync("npm run db:init 2>&1", { env: { ...process.env, DB_NAME: name }, encoding: "utf8" });
  // The script carries on after a failed statement, but here that should stop everything.
  if (output.includes("[WARNING]")) throw new Error(`Setting up the test database failed:\n${output}`);
}
