# Database Initialization & Migrations

This folder contains all the SQL scripts needed to initialize and update the Cycle Auction System database.

## 📂 File Structure

- **`01_initial_schema.sql`**: The core foundation. This creates all tables (`Person`, `Student`, `Cycle`, `Auction`, `Bids`, etc.) from scratch.
- **`02_add_auth.sql`**: Migration script that adds `PasswordHash` and updates `Email` constraints for the login system.
- **`03_add_photos.sql`**: Migration script that adds the `Cycle_Photos` table.
- **`sample_queries.sql`**: A reference file containing examples of API testing payloads and basic queries. (Not executed during automated init).

## 🚀 How to Initialize the Database Automatically

You no longer need to copy and paste SQL into MySQL Workbench!

1. Ensure MySQL is running on your machine.
2. Ensure your `.env` file is set up correctly in the `backend/` folder:
   ```env
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=mydb
   PORT=4000
   JWT_SECRET=your_secret_key
   ```
3. Run the following command in your terminal from the `backend` folder:
   ```bash
   npm run db:init
   ```

The script will automatically connect to your database, read files `01` to `03` in order, and execute them safely.
