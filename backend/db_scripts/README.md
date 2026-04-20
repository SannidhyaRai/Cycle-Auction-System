# Database Scripts

This folder contains all database scripts for the Cycle Auction System.

## Files

### 1. `full_db_script.sql`
**Purpose:** Creates the complete database schema from scratch.

**When to use:** Fresh installation - run this if setting up the database for the first time.

```sql
-- Run in MySQL Workbench:
SOURCE path/to/full_db_script.sql;
```

### 2. `migration_add_auth.sql`
**Purpose:** Adds authentication columns to an existing database.

**When to use:** If you already have the base schema and just need to add:
- PasswordHash to Person table
- Roll_No, Branch, Year to Student table

```sql
-- Run in MySQL Workbench:
SOURCE path/to/migration_add_auth.sql;
```

### 3. `backend_apis.sql`
**Purpose:** Documents the backend API endpoints and sample calls.

**What it contains:**
- API endpoint definitions
- Sample JSON payloads for testing
- Expected responses

---

## Quick Start

### Option A: New Database
1. Run `full_db_script.sql` in MySQL
2. Your database is ready!

### Option B: Existing Database
1. Run `migration_add_auth.sql` in MySQL
2. Authentication is now enabled!

---

## Database Schema

### Tables

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| Person | Users (students/admins) | Persson id, Name, Email, Contact number, PasswordHash |
| Student | Student details | student id (Roll No), Person_Persson id, Branch, Year, Hostel |
| Admin | Admin users | Person_Persson id |
| Cycle | Cycles for sale | Cycle ID, Brand, Model, Age, Person_Persson id |
| Auction | Active auctions | auction_id, Start_time, end_time, current_bid, Cycle_Cycle ID |
| Bids | Bid records | bid_id, amount, Person_Persson id, Auction_auction_id |
| Payment | Payment records | Payment_id, Amount, Status, Auction_auction_id, Person_Persson id |
| Complaints | User complaints | Complaint_id, Description, Status, Auction_auction_id, Person_Persson id |
| Cycle_Status_History | Status changes | Changed_at, Cycle_Cycle ID, Status |

---

## Column Naming Convention

All columns containing spaces use backticks:
- `Persson id`
- `Contact number`
- `Cycle ID`
- `student id`
- etc.

---

## Testing the APIs

After setting up the database and starting the backend:

1. **Register:** POST /api/register with name, email, password, rollNumber, branch, year, hostel
2. **Login:** POST /api/login with email, password
3. **Profile:** GET /api/profile (requires JWT from login)

See `backend_apis.sql` for complete examples.