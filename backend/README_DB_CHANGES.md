# Database Change Log

## 1. Schema Changes
- Change:
  ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255)
- Reason:
  Needed secure authentication support
- Impact:
  Enables login system

## 2. Query Fixes

### Before (Broken)
INSERT INTO Person (Name, Email, Contact, Password)

### After (Fixed)
INSERT INTO Person (`Name`, `Email`, `Contact number`, `PasswordHash`)

### Reason:
Column mismatch + missing password field

---

## 3. New Features Added
- User authentication (bcrypt + JWT)
- Profile retrieval using JOIN

---

## 4. Known Design Limitations
- Column names contain spaces (requires backticks)
- No separate auth table (kept minimal for project constraints)

---

## 5. Testing Steps
- Run:
  SELECT * FROM Person;
  SELECT * FROM Student;
- Register → verify both tables updated
- Login → verify JWT returned
- Profile → verify correct data