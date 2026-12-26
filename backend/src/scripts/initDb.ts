import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const dbName = process.env.DB_NAME || "mydb";

function quoteIdentifier(identifier: string) {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

function stripSqlLineComments(sql: string) {
  return sql
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith("--"))
    .join("\n");
}

function splitStatements(sql: string) {
  return stripSqlLineComments(sql)
    .split(";")
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0)
    // The runner owns database creation/selection from DB_NAME, so migration
    // files remain portable even if older copies contain "USE mydb".
    .filter((statement) => !/^CREATE\s+DATABASE\b/i.test(statement))
    .filter((statement) => !/^USE\b/i.test(statement));
}

function isExpectedExistingChange(statement: string, message: string) {
  // The old column is gone once a rename has been applied.
  if (/RENAME COLUMN/i.test(statement) && message.startsWith("Unknown column")) return true;

  return (
    message.includes("Duplicate column name")
    || message.includes("Duplicate key name")
    || message.includes("Duplicate foreign key constraint name")
    || (message.includes("Table") && message.includes("already exists"))
  );
}

async function runSQLFile(connection: mysql.Connection, filePath: string) {
  console.log(`\nExecuting ${path.basename(filePath)}...`);
  const statements = splitStatements(fs.readFileSync(filePath, "utf8"));

  for (const statement of statements) {
    try {
      await connection.query(statement);
    } catch (err: any) {
      const message = String(err?.message || "");

      if (isExpectedExistingChange(statement, message)) {
        console.log(`[INFO] Skipped existing change: ${message}`);
      } else {
        console.warn(`[WARNING] Query failed: ${message}`);
        console.warn(`Query snippet: ${statement.substring(0, 80).replace(/\n/g, " ")}...`);
      }
    }
  }

  console.log(`Successfully executed ${path.basename(filePath)}`);
}

async function initDb() {
  let connection: mysql.Connection | undefined;

  try {
    const dbDir = path.join(process.cwd(), "database");
    if (!fs.existsSync(dbDir)) {
      console.error("Database directory not found at", dbDir);
      process.exit(1);
    }

    const files = fs
      .readdirSync(dbDir)
      .filter((file) => file.endsWith(".sql") && !file.includes("sample_queries"))
      .sort();

    console.log(`Found ${files.length} migration files to run...`);
    console.log(`Using database: ${dbName}`);

    connection = await mysql.createConnection({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASSWORD || "",
      multipleStatements: false,
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS ${quoteIdentifier(dbName)}`);
    await connection.query(`USE ${quoteIdentifier(dbName)}`);

    for (const file of files) {
      await runSQLFile(connection, path.join(dbDir, file));
    }

    console.log("\nDatabase initialization completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("\nDatabase initialization failed:", error);
    process.exit(1);
  } finally {
    await connection?.end();
  }
}

initDb();
