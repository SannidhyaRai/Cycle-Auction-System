-- ============================================================================
-- CYCLE AUCTION SYSTEM - FULL DATABASE SCRIPT
-- ============================================================================
-- This script creates the complete database schema for the Cycle Auction System
-- Run this in MySQL Workbench to set up the database from scratch
-- ============================================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS mydb;
USE mydb;

-- ============================================================================
-- ITERATION 001: Original Schema + Authentication Fix
-- ============================================================================

-- -----------------------------------------------------
-- Table: Person (Users - Students & Admins)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Person (
  `Persson id` INT NOT NULL AUTO_INCREMENT,
  `Name` VARCHAR(45) NOT NULL,
  `Email` VARCHAR(45) NULL,
  `Contact number` INT NULL,
  `PasswordHash` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`Persson id`),
  UNIQUE INDEX `Email_UNIQUE` (`Email` ASC)
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Student (Extends Person with student info)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Student (
  `student id` INT NOT NULL,
  `Hostel` VARCHAR(45) NULL,
  `Person_Persson id` INT NOT NULL,
  `Branch` VARCHAR(100) NULL,
  `Year` VARCHAR(20) NULL,
  PRIMARY KEY (`student id`),
  INDEX `fk_Student_Person_idx` (`Person_Persson id` ASC),
  CONSTRAINT `fk_Student_Person`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Admin (Admin users referencing Person)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Admin (
  `Person_Persson id` INT NOT NULL,
  INDEX `fk_Admin_Person1_idx` (`Person_Persson id` ASC),
  CONSTRAINT `fk_Admin_Person1`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Cycle (Cycles listed for sale/auction)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Cycle (
  `Cycle ID` INT NOT NULL AUTO_INCREMENT,
  `Brand` VARCHAR(45) NULL,
  `Model` VARCHAR(45) NULL,
  `Age` INT NULL,
  `Colour` VARCHAR(45) NULL,
  `gear_count` VARCHAR(45) NULL,
  `break_type` VARCHAR(45) NULL,
  `frame_size` VARCHAR(45) NULL,
  `description` VARCHAR(100) NULL,
  `Person_Persson id` INT NOT NULL,
  PRIMARY KEY (`Cycle ID`),
  INDEX `fk_Cycle_Person1_idx` (`Person_Persson id` ASC),
  CONSTRAINT `fk_Cycle_Person1`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Auction (Active auctions for cycles)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Auction (
  `auction_id` INT NOT NULL AUTO_INCREMENT,
  `Start_time` DATETIME NOT NULL,
  `end_time` DATETIME NOT NULL,
  `current_bid` DECIMAL(8,2) NULL,
  `min_bid` DECIMAL(8,2) NULL,
  `Cycle_Cycle ID` INT NOT NULL,
  `Auctioncol` VARCHAR(45) NULL,
  PRIMARY KEY (`auction_id`),
  INDEX `fk_Auction_Cycle1_idx` (`Cycle_Cycle ID` ASC),
  CONSTRAINT `fk_Auction_Cycle1`
    FOREIGN KEY (`Cycle_Cycle ID`)
    REFERENCES mydb.Cycle (`Cycle ID`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Bids (Bids placed on auctions)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Bids (
  `bid_id` INT NOT NULL AUTO_INCREMENT,
  `amount` DECIMAL(8,2) NOT NULL,
  `bid_time` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `Person_Persson id` INT NOT NULL,
  `Auction_auction_id` INT NOT NULL,
  PRIMARY KEY (`bid_id`),
  INDEX `fk_Bids_Person1_idx` (`Person_Persson id` ASC),
  INDEX `fk_Bids_Auction1_idx` (`Auction_auction_id` ASC),
  CONSTRAINT `fk_Bids_Person1`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_Bids_Auction1`
    FOREIGN KEY (`Auction_auction_id`)
    REFERENCES mydb.Auction (`auction_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Payment (Payment records for won auctions)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Payment (
  `Payment_id` INT NOT NULL AUTO_INCREMENT,
  `Amount` DECIMAL(8,2) NOT NULL,
  `Status` VARCHAR(45) NOT NULL DEFAULT 'PENDING',
  `payed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Auction_auction_id` INT NOT NULL,
  `Person_Persson id` INT NOT NULL,
  PRIMARY KEY (`Payment_id`),
  INDEX `fk_Payment_Auction1_idx` (`Auction_auction_id` ASC),
  INDEX `fk_Payment_Person1_idx` (`Person_Persson id` ASC),
  CONSTRAINT `fk_Payment_Auction1`
    FOREIGN KEY (`Auction_auction_id`)
    REFERENCES mydb.Auction (`auction_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_Payment_Person1`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Complaints (User complaints about auctions)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Complaints (
  `datetime` TIMESTAMP NOT NULL,
  `Complaint_id` INT NULL AUTO_INCREMENT,
  `Description` VARCHAR(150) NOT NULL,
  `Status` VARCHAR(45) NULL DEFAULT 'OPEN',
  `Auction_auction_id` INT NOT NULL,
  `Person_Persson id` INT NOT NULL,
  PRIMARY KEY (`Complaint_id`),
  INDEX `fk_Complaints_Auction1_idx` (`Auction_auction_id` ASC),
  INDEX `fk_Complaints_Person1_idx` (`Person_Persson id` ASC),
  CONSTRAINT `fk_Complaints_Auction1`
    FOREIGN KEY (`Auction_auction_id`)
    REFERENCES mydb.Auction (`auction_id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION,
  CONSTRAINT `fk_Complaints_Person1`
    FOREIGN KEY (`Person_Persson id`)
    REFERENCES mydb.Person (`Persson id`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- -----------------------------------------------------
-- Table: Cycle_Status_History (History of cycle status changes)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS Cycle_Status_History (
  `Changed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Cycle_Cycle ID` INT NOT NULL,
  `Status` VARCHAR(45) NOT NULL,
  PRIMARY KEY (`Changed_at`, `Cycle_Cycle ID`),
  INDEX `fk_Cycle_Status_History_Cycle1_idx` (`Cycle_Cycle ID` ASC),
  CONSTRAINT `fk_Cycle_Status_History_Cycle1`
    FOREIGN KEY (`Cycle_Cycle ID`)
    REFERENCES mydb.Cycle (`Cycle ID`)
    ON DELETE NO ACTION
    ON UPDATE NO ACTION
) ENGINE = InnoDB;

-- ============================================================================
-- ADDITIONAL CONSTRAINTS & INDEXES
-- ============================================================================

-- Add unique index on Student.Person_Persson id to prevent duplicates
-- (Run only if Student table already exists)
-- ALTER TABLE Student ADD UNIQUE INDEX idx_student_person_id (`Person_Persson id`);

-- ============================================================================
-- VERIFICATION QUERIES (run these to verify setup)
-- ============================================================================
-- SHOW TABLES;
-- SHOW COLUMNS FROM Person;
-- SHOW COLUMNS FROM Student;
-- SHOW COLUMNS FROM Cycle;
-- SHOW COLUMNS FROM Auction;
-- SHOW COLUMNS FROM Bids;
-- ============================================================================

-- ============================================================================
-- SAMPLE DATA (optional - for testing)
-- ============================================================================
-- Insert a test user (Password: test123)
-- INSERT INTO Person (`Name`, `Email`, `Contact number`, `PasswordHash`)
-- VALUES ('Test User', 'test@snu.edu.in', 9876543210, '$2a$10$hashedpasswordhere');

-- ============================================================================
-- END OF DATABASE SCRIPT
-- ============================================================================