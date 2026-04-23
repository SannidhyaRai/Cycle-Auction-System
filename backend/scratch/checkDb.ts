import { pool } from '../src/db.js';

async function check() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`cycle_photos\` (
        \`photo_id\` int NOT NULL AUTO_INCREMENT,
        \`cycle_id\` int NOT NULL,
        \`photo_url\` varchar(255) NOT NULL,
        PRIMARY KEY (\`photo_id\`),
        KEY \`fk_photo_cycle\` (\`cycle_id\`),
        CONSTRAINT \`fk_photo_cycle\` FOREIGN KEY (\`cycle_id\`) REFERENCES \`cycle\` (\`cycle_id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log("Created cycle_photos");
  } catch (err) {
    console.error(err);
  } finally {
    connection.release();
    process.exit(0);
  }
}
check();
