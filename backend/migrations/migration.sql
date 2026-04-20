-- ============================================================================
-- DATABASE MIGRATION FILE - APPEND ONLY
-- Run migrations in order from ITERATION_001 onwards
-- Each iteration must be clearly labeled and explained
-- ============================================================================

-- ============================================================================
-- ITERATION 001: Authentication + Integrity Fix
-- ============================================================================
-- Problem:
--   1. No password storage in Person table - cannot implement authentication
--   2. Email can be NULL - breaks login lookup
--   3. Student table missing UNIQUE constraint on foreign key - allows duplicate records
--   4. No Admin table with primary key defined
--
-- Why this change is required:
--   - Need PasswordHash column to store bcrypt hashed passwords
--   - Email NOT NULL ensures login queries always work
--   - UNIQUE on Student(Person_Persson id) prevents multiple Student records per Person
--   - Admin table needs primary key for proper foreign key relationships
--
-- Impact:
--   - Enables user registration with password storage
--   - Login system becomes functional
--   - Profile page can fetch complete user data via JOIN
-- ============================================================================

-- Step 1: Add PasswordHash column to Person table
-- Problem: No password storage for authentication
-- Solution: Add VARCHAR column to store bcrypt hash
ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255) NOT NULL;

-- Step 2: Modify Email to NOT NULL
-- Problem: Email can be NULL, breaks login lookup queries
-- Solution: Ensure Email is always required
ALTER TABLE Person MODIFY COLUMN Email VARCHAR(255) NOT NULL;

-- Step 3: Add missing columns to Student table
-- Problem: Student table missing Branch, Year columns (student id is already the roll number)
-- Solution: Add Branch and Year columns to store student academic information
-- Note: student id column already exists and serves as Roll Number
ALTER TABLE Student ADD COLUMN Branch VARCHAR(100) NULL;
ALTER TABLE Student ADD COLUMN Year VARCHAR(20) NULL;

-- Step 4: Add UNIQUE constraint on Student foreign key
-- Problem: No constraint preventing duplicate Student records for same Person
-- Solution: Add UNIQUE constraint on Person_Persson id
ALTER TABLE Student ADD UNIQUE INDEX idx_student_person_id (`Person_Persson id`);

-- Step 5: Define Admin table primary key
-- Problem: No explicit primary key on Admin table
-- Solution: Add primary key constraint if not exists
-- Note: Only run if Admin table exists
-- ALTER TABLE Admin MODIFY COLUMN `Person_Persson id` INT PRIMARY KEY;

-- ============================================================================
-- VERIFICATION QUERIES (run these to verify migration)
-- ============================================================================
-- SELECT * FROM Person LIMIT 5;
-- SELECT * FROM Student LIMIT 5;
-- SHOW COLUMNS FROM Person LIKE 'PasswordHash';
-- SHOW COLUMNS FROM Person LIKE 'Email';
-- SHOW COLUMNS FROM Student LIKE 'Roll_No';
-- SHOW COLUMNS FROM Student LIKE 'Branch';
-- SHOW COLUMNS FROM Student LIKE 'Year';
-- SHOW INDEX FROM Student WHERE Key_name = 'idx_student_person_id';
-- ============================================================================