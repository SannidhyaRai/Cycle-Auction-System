-- Schema migration for authentication
-- Run this SQL in your MySQL database

ALTER TABLE Person ADD COLUMN PasswordHash VARCHAR(255) NOT NULL;
ALTER TABLE Person MODIFY COLUMN `Contact number` VARCHAR(15);
-- Verification queries
-- SELECT * FROM Person;
-- SELECT * FROM Student;