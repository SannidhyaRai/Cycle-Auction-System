# Database

## schema.sql

The complete database schema for the Cycle Auction System.

## schema_002_listing_details.sql

Upgrades older databases: saves the listing title, condition and model year, and allows longer descriptions and notifications. New databases already have these from `schema.sql`.

## schema_003_handover.sql

Upgrades older databases: saves when a cycle was handed over to the winner.

## Run

From the `backend/` folder:

```bash
npm run db:init
```

## Tables

| Table | Description |
|---|---|
| `student` | User accounts — id, name, email, contact, password, hostel, branch, year, is_admin |
| `cycle` | Cycle details with owner FK to student |
| `auction` | Auction listings with end tracking and winner |
| `bids` | Bid records FK to student and auction |
| `cycle_photos` | Photo URLs per cycle |
| `payment` | Payment records FK to student and auction |
| `complaints` | Complaint records FK to student and auction |
| `cycle_status_history` | Audit log of cycle status changes |
| `notifications` | User notifications FK to student |

## Notes

- `is_admin` is stored in the `student` table — no need for ADMIN_EMAILS in `.env`
- All user FKs point to `student.student_id` (10-digit varchar)
- `student_id` is the primary key everywhere — no separate `person` table