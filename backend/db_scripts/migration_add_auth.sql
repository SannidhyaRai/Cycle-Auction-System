-- ============================================================================
-- MIGRATION: Add Authentication Support
-- ============================================================================
-- Run this script if you already have the database schema but need to add authentication
-- This adds PasswordHash to Person and academic fields to Student
-- ============================================================================

-- Step 1: Add PasswordHash column to Person table
ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255) NOT NULL;

-- Step 2: Make Email NOT NULL (was previously nullable)
ALTER TABLE Person MODIFY COLUMN Email VARCHAR(45) NOT NULL;

-- Step 3: Add academic columns to Student table
ALTER TABLE Student ADD COLUMN Roll_No VARCHAR(20) NULL;
ALTER TABLE Student ADD COLUMN Branch VARCHAR(100) NULL;
ALTER TABLE Student ADD COLUMN Year VARCHAR(20) NULL;

-- Step 4: Add unique constraint to prevent duplicate Student records (optional)
-- ALTER TABLE Student ADD UNIQUE INDEX idx_student_person_id (`Person_Persson id`);

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================
-- SHOW COLUMNS FROM Person LIKE 'PasswordHash';
-- SHOW COLUMNS FROM Student LIKE 'Roll_No';
-- SELECT `Persson id`, Name, Email, PasswordHash FROM Person LIMIT 5;
-- SELECT * FROM Student LIMIT 5;
-- ============================================================================