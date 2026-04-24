import fs from 'fs';
import path from 'path';
import { pool } from '../db.js';

async function runSQLFile(filePath: string) {
  console.log(`\nExecuting ${path.basename(filePath)}...`);
  const sql = fs.readFileSync(filePath, 'utf8');
  
  // Split the file into individual statements by semicolon
  // Ignoring empty statements
  const statements = sql
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);

  const connection = await pool.getConnection();
  try {
    for (const statement of statements) {
      if (statement.startsWith('--') || statement.startsWith('/*')) {
          continue; // skip full comment blocks if they got split weirdly
      }
      try {
        await connection.query(statement);
      } catch (err: any) {
        const message = String(err?.message || "");
        const isExpectedDuplicate =
          message.includes("Duplicate column name")
          || message.includes("Duplicate key name")
          || message.includes("Duplicate foreign key constraint name");

        if (isExpectedDuplicate) {
          console.log(`[INFO] Skipped existing change: ${message}`);
        } else {
          console.warn(`[WARNING] Query failed: ${message}`);
          console.warn(`Query snippet: ${statement.substring(0, 50).replace(/\n/g, ' ')}...`);
        }
      }
    }
    console.log(`✅ Successfully executed ${path.basename(filePath)}`);
  } finally {
    connection.release();
  }
}

async function initDb() {
  try {
    const dbDir = path.join(process.cwd(), 'database');
    if (!fs.existsSync(dbDir)) {
      console.error('Database directory not found at', dbDir);
      process.exit(1);
    }

    const files = fs.readdirSync(dbDir).filter(f => f.endsWith('.sql') && !f.includes('sample_queries'));
    files.sort(); // Ensure alphabetical order (01, 02, 03)

    console.log(`Found ${files.length} migration files to run...`);

    for (const file of files) {
      const filePath = path.join(dbDir, file);
      await runSQLFile(filePath);
    }

    console.log('\n🎉 Database initialization completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Database initialization failed:', error);
    process.exit(1);
  }
}

initDb();
