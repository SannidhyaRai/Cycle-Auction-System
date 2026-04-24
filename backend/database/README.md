# Database Initialization & Migrations

This folder contains the SQL files used by `backend/src/scripts/initDb.ts`.

## Files

- `01_initial_schema.sql`
  Creates the latest full schema for a brand-new database.
- `02_admin_support.sql`
  Adds admin moderation fields for older databases that were created before admin features existed.
- `03_notifications_and_winner.sql`
  Adds winner tracking and notifications for older databases.
- `sample_queries.sql`
  Manual API examples. Not executed by the migration runner.

## How `db:init` Works

From the `backend/` folder:

```bash
npm run db:init
```

The runner:

1. reads every `.sql` file in `backend/database/`
2. ignores `sample_queries.sql`
3. runs files in filename order

## Why Duplicate Messages Can Happen

This project intentionally keeps:

- one full latest schema for fresh installs
- additive follow-up SQL files for older databases

So on a fresh database:

- `01_initial_schema.sql` creates the newest columns and tables
- later migration files may try to add the same fields again

That is expected. The migration runner is tolerant by design.

## Required Environment Variables

Example `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mydb
DB_USER=root
DB_PASSWORD=your_mysql_password
PORT=4000
JWT_SECRET=replace_this_with_a_long_secret
ADMIN_EMAILS=admin@snu.edu.in
PUBLIC_BACKEND_URL=http://localhost:4000
```
