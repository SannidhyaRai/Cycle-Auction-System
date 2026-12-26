-- Cycle Auction System - Complete Database Schema

CREATE DATABASE IF NOT EXISTS mydb;
USE mydb;

-- ================================================================
-- student
-- ================================================================
CREATE TABLE IF NOT EXISTS `student` (
  `student_id` varchar(20) NOT NULL,
  `name` varchar(45) NOT NULL,
  `email` varchar(45) DEFAULT NULL UNIQUE,
  `contact_number` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `hostel` varchar(45) DEFAULT NULL,
  `branch` varchar(100) DEFAULT NULL,
  `year` varchar(20) DEFAULT NULL,
  `is_admin` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- cycle
-- ================================================================
CREATE TABLE IF NOT EXISTS `cycle` (
  `cycle_id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(100) DEFAULT NULL,
  `brand` varchar(45) DEFAULT NULL,
  `model` varchar(45) DEFAULT NULL,
  `category` varchar(45) DEFAULT NULL,
  `cycle_condition` varchar(20) DEFAULT NULL,
  `model_year` int DEFAULT NULL,
  `colour` varchar(45) DEFAULT NULL,
  `gear_count` varchar(45) DEFAULT NULL,
  `brake_type` varchar(45) DEFAULT NULL,
  `frame_size` varchar(45) DEFAULT NULL,
  `weight` decimal(5,1) DEFAULT NULL,
  `description` varchar(1000) DEFAULT NULL,
  `owner_id` varchar(20) NOT NULL,
  PRIMARY KEY (`cycle_id`),
  KEY `fk_cycle_owner` (`owner_id`),
  CONSTRAINT `fk_cycle_owner` FOREIGN KEY (`owner_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- auction
-- ================================================================
CREATE TABLE IF NOT EXISTS `auction` (
  `auction_id` int NOT NULL AUTO_INCREMENT,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `current_bid` decimal(8,2) DEFAULT NULL,
  `min_bid` decimal(8,2) DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL,
  `ended_by` varchar(20) DEFAULT NULL,
  `winner_id` varchar(20) DEFAULT NULL,
  `handed_over_at` datetime DEFAULT NULL,
  `cycle_id` int NOT NULL,
  PRIMARY KEY (`auction_id`),
  KEY `fk_auction_cycle` (`cycle_id`),
  KEY `fk_auction_ended_by` (`ended_by`),
  KEY `fk_auction_winner` (`winner_id`),
  CONSTRAINT `fk_auction_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`),
  CONSTRAINT `fk_auction_ended_by` FOREIGN KEY (`ended_by`) REFERENCES `student` (`student_id`),
  CONSTRAINT `fk_auction_winner` FOREIGN KEY (`winner_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- bids
-- ================================================================
CREATE TABLE IF NOT EXISTS `bids` (
  `bid_id` int NOT NULL AUTO_INCREMENT,
  `amount` decimal(8,2) NOT NULL,
  `bid_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `bidder_id` varchar(20) NOT NULL,
  `auction_id` int NOT NULL,
  PRIMARY KEY (`bid_id`),
  KEY `fk_bid_student` (`bidder_id`),
  KEY `fk_bid_auction` (`auction_id`),
  CONSTRAINT `fk_bid_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_bid_student` FOREIGN KEY (`bidder_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- cycle_photos
-- ================================================================
CREATE TABLE IF NOT EXISTS `cycle_photos` (
  `photo_id` int NOT NULL AUTO_INCREMENT,
  `cycle_id` int NOT NULL,
  `photo_url` varchar(255) NOT NULL,
  PRIMARY KEY (`photo_id`),
  KEY `fk_photo_cycle` (`cycle_id`),
  CONSTRAINT `fk_photo_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- payment
-- ================================================================
CREATE TABLE IF NOT EXISTS `payment` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `amount` decimal(8,2) NOT NULL,
  `status` varchar(45) NOT NULL DEFAULT 'PENDING',
  `payed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `auction_id` int NOT NULL,
  `student_id` varchar(20) NOT NULL,
  PRIMARY KEY (`payment_id`),
  KEY `fk_payment_auction` (`auction_id`),
  KEY `fk_payment_student` (`student_id`),
  CONSTRAINT `fk_payment_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_payment_student` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- complaints
-- ================================================================
CREATE TABLE IF NOT EXISTS `complaints` (
  `complaint_id` int NOT NULL AUTO_INCREMENT,
  `datetime` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `description` varchar(150) NOT NULL,
  `status` varchar(45) DEFAULT 'OPEN',
  `admin_response` varchar(255) DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `resolved_by` varchar(20) DEFAULT NULL,
  `auction_id` int NOT NULL,
  `student_id` varchar(20) NOT NULL,
  PRIMARY KEY (`complaint_id`),
  KEY `fk_complaints_auction` (`auction_id`),
  KEY `fk_complaints_student` (`student_id`),
  KEY `fk_complaints_resolved_by` (`resolved_by`),
  CONSTRAINT `fk_complaints_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_complaints_student` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`),
  CONSTRAINT `fk_complaints_resolved_by` FOREIGN KEY (`resolved_by`) REFERENCES `student` (`student_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- cycle_status_history
-- ================================================================
CREATE TABLE IF NOT EXISTS `cycle_status_history` (
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `cycle_id` int NOT NULL,
  `status` varchar(45) NOT NULL,
  PRIMARY KEY (`changed_at`,`cycle_id`),
  KEY `fk_history_cycle` (`cycle_id`),
  CONSTRAINT `fk_history_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ================================================================
-- notifications
-- ================================================================
CREATE TABLE IF NOT EXISTS `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `title` varchar(120) NOT NULL,
  `message` varchar(500) NOT NULL,
  `type` varchar(45) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `student_id` varchar(20) NOT NULL,
  `auction_id` int DEFAULT NULL,
  `complaint_id` int DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notifications_student` (`student_id`),
  KEY `fk_notifications_auction` (`auction_id`),
  KEY `fk_notifications_complaint` (`complaint_id`),
  CONSTRAINT `fk_notifications_student` FOREIGN KEY (`student_id`) REFERENCES `student` (`student_id`),
  CONSTRAINT `fk_notifications_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_notifications_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;