# Database Change Log

## ITERATION 001: Authentication + Integrity Fix

### Schema Changes

#### 1. Add PasswordHash Column
- Change:
  ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255) NOT NULL;
- Problem:
  No password storage in Person table - cannot implement authentication
- Solution:
  Add VARCHAR column to store bcrypt hashed passwords
- Impact:
  Enables user registration with password storage

#### 2. Modify Email to NOT NULL
- Change:
  ALTER TABLE Person MODIFY COLUMN Email VARCHAR(255) NOT NULL;
- Problem:
  Email can be NULL - breaks login lookup queries
- Solution:
  Ensure Email is always required
- Impact:
  Login system queries always work

#### 3. Add Columns to Student Table
- Change:
  ALTER TABLE Student ADD COLUMN Branch VARCHAR(100) NULL;
  ALTER TABLE Student ADD COLUMN Year VARCHAR(20) NULL;
- Problem:
  Student table missing Branch, Year columns (student id serves as Roll Number)
- Solution:
  Add Branch and Year columns to store student academic information
- Impact:
  Registration can store academic details
- Note:
  `student id` column already exists and serves as Roll Number

#### 4. Add UNIQUE on Student Foreign Key
- Change:
  ALTER TABLE Student ADD UNIQUE INDEX idx_student_person_id (`Person_Persson id`);
- Problem:
  No constraint preventing duplicate Student records for same Person
- Solution:
  Add UNIQUE constraint on Person_Persson id
- Impact:
  One Student record per Person guaranteed

---

## Query Fixes

### Registration Insert (Before - Broken)
```sql
INSERT INTO Person (Name, Email, Contact, Password)
```
- Reason: Column mismatch (Contact vs `Contact number`) + missing PasswordHash

### Registration Insert (After - Fixed)
```sql
INSERT INTO Person (`Name`, `Email`, `Contact number`, `PasswordHash`) VALUES (?, ?, ?, ?)
```
- Reason: Uses correct backtick-wrapped column names

### Login Query (Before - Broken)
```sql
SELECT ... p.Contact, p.Password
```
- Reason: Wrong column names

### Login Query (After - Fixed)
```sql
SELECT p.`Persson id` AS id, p.Name, p.Email, p.`Contact number` AS Contact, p.PasswordHash, ...
FROM Person p JOIN Student s ON p.`Persson id` = s.`Person_Persson id` WHERE p.Email = ?
```
- Reason: Correct column names with backticks for spaces

---

## New Features Added

1. User Authentication
   - bcrypt password hashing on registration
   - bcrypt password comparison on login
   - JWT token generation

2. Profile Retrieval
   - JOIN query between Person + Student tables
   - Returns Name, Email, Contact number, Hostel

---

## Known Design Limitations

1. Column names contain spaces
   - Requires backticks in every query
   - Example: `Contact number`, `Persson id`

2. No Separate Auth Table
   - Kept minimal for project constraints
   - Password stored in Person table

---

## Testing Steps

1. Run migration:
   ```sql
   ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255) NOT NULL;
   ```

2. Verify tables:
   ```sql
   SELECT * FROM Person;
   SELECT * FROM Student;
   ```

3. Test registration:
   - POST /api/register with valid data
   - Verify Person table has PasswordHash
   - Verify Student table has record

4. Test login:
   - POST /api/login with credentials
   - Verify JWT token returned

5. Test profile:
   - GET /api/profile with JWT
   - Verify correct user data returned