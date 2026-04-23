import { pool } from '../src/db.js';

async function alter() {
  const connection = await pool.getConnection();
  try {
    console.log("Altering columns...");
    await connection.query("ALTER TABLE student MODIFY student_id VARCHAR(20) NOT NULL;");
    await connection.query("ALTER TABLE person MODIFY contact_number VARCHAR(20);");
    await connection.query("ALTER TABLE cycle MODIFY gear_count VARCHAR(45);");
    console.log("Success");
  } catch (err) {
    console.error(err);
  } finally {
    connection.release();
    process.exit(0);
  }
}
alter();
