-- ============================================================================
-- CYCLE AUCTION SYSTEM - FULL DATABASE SCRIPT
-- ============================================================================
-- Clean, optimized snake_case schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS mydb;
USE mydb;

CREATE TABLE IF NOT EXISTS `person` (
  `person_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(45) NOT NULL,
  `email` varchar(45) DEFAULT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  PRIMARY KEY (`person_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `student` (
  `student_id` varchar(20) NOT NULL,
  `hostel` varchar(45) DEFAULT NULL,
  `branch` varchar(100) DEFAULT NULL,
  `year` varchar(20) DEFAULT NULL,
  `person_id` int NOT NULL,
  PRIMARY KEY (`student_id`),
  KEY `fk_student_person` (`person_id`),
  CONSTRAINT `fk_student_person` FOREIGN KEY (`person_id`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `cycle` (
  `cycle_id` int NOT NULL AUTO_INCREMENT,
  `brand` varchar(45) DEFAULT NULL,
  `model` varchar(45) DEFAULT NULL,
  `age` int DEFAULT NULL,
  `colour` varchar(45) DEFAULT NULL,
  `gear_count` varchar(45) DEFAULT NULL,
  `brake_type` varchar(45) DEFAULT NULL,
  `frame_size` varchar(45) DEFAULT NULL,
  `description` varchar(150) DEFAULT NULL,
  `owner_id` int NOT NULL,
  PRIMARY KEY (`cycle_id`),
  KEY `fk_cycle_owner` (`owner_id`),
  CONSTRAINT `fk_cycle_owner` FOREIGN KEY (`owner_id`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `auction` (
  `auction_id` int NOT NULL AUTO_INCREMENT,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `current_bid` decimal(8,2) DEFAULT NULL,
  `min_bid` decimal(8,2) DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL,
  `ended_by` int DEFAULT NULL,
  `winner_id` int DEFAULT NULL,
  `cycle_id` int NOT NULL,
  PRIMARY KEY (`auction_id`),
  KEY `fk_auction_cycle` (`cycle_id`),
  KEY `fk_auction_ended_by` (`ended_by`),
  KEY `fk_auction_winner` (`winner_id`),
  CONSTRAINT `fk_auction_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`),
  CONSTRAINT `fk_auction_ended_by` FOREIGN KEY (`ended_by`) REFERENCES `person` (`person_id`),
  CONSTRAINT `fk_auction_winner` FOREIGN KEY (`winner_id`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `bids` (
  `bid_id` int NOT NULL AUTO_INCREMENT,
  `amount` decimal(8,2) NOT NULL,
  `bid_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `bidder_id` int NOT NULL,
  `auction_id` int NOT NULL,
  PRIMARY KEY (`bid_id`),
  KEY `fk_bid_person` (`bidder_id`),
  KEY `fk_bid_auction` (`auction_id`),
  CONSTRAINT `fk_bid_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_bid_person` FOREIGN KEY (`bidder_id`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `cycle_photos` (
  `photo_id` int NOT NULL AUTO_INCREMENT,
  `cycle_id` int NOT NULL,
  `photo_url` varchar(255) NOT NULL,
  PRIMARY KEY (`photo_id`),
  KEY `fk_photo_cycle` (`cycle_id`),
  CONSTRAINT `fk_photo_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `payment` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `amount` decimal(8,2) NOT NULL,
  `status` varchar(45) NOT NULL DEFAULT 'PENDING',
  `payed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `auction_id` int NOT NULL,
  `person_id` int NOT NULL,
  PRIMARY KEY (`payment_id`),
  KEY `fk_payment_auction` (`auction_id`),
  KEY `fk_payment_person` (`person_id`),
  CONSTRAINT `fk_payment_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_payment_person` FOREIGN KEY (`person_id`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `complaints` (
  `complaint_id` int NOT NULL AUTO_INCREMENT,
  `datetime` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `description` varchar(150) NOT NULL,
  `status` varchar(45) DEFAULT 'OPEN',
  `admin_response` varchar(255) DEFAULT NULL,
  `resolved_at` timestamp NULL DEFAULT NULL,
  `resolved_by` int DEFAULT NULL,
  `auction_id` int NOT NULL,
  `person_id` int NOT NULL,
  PRIMARY KEY (`complaint_id`),
  KEY `fk_complaints_auction` (`auction_id`),
  KEY `fk_complaints_person` (`person_id`),
  KEY `fk_complaints_resolved_by` (`resolved_by`),
  CONSTRAINT `fk_complaints_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_complaints_person` FOREIGN KEY (`person_id`) REFERENCES `person` (`person_id`),
  CONSTRAINT `fk_complaints_resolved_by` FOREIGN KEY (`resolved_by`) REFERENCES `person` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `cycle_status_history` (
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `cycle_id` int NOT NULL,
  `status` varchar(45) NOT NULL,
  PRIMARY KEY (`changed_at`,`cycle_id`),
  KEY `fk_history_cycle` (`cycle_id`),
  CONSTRAINT `fk_history_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `cycle` (`cycle_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `title` varchar(120) NOT NULL,
  `message` varchar(255) NOT NULL,
  `type` varchar(45) NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT 0,
  `person_id` int NOT NULL,
  `auction_id` int DEFAULT NULL,
  `complaint_id` int DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notifications_person` (`person_id`),
  KEY `fk_notifications_auction` (`auction_id`),
  KEY `fk_notifications_complaint` (`complaint_id`),
  CONSTRAINT `fk_notifications_person` FOREIGN KEY (`person_id`) REFERENCES `person` (`person_id`),
  CONSTRAINT `fk_notifications_auction` FOREIGN KEY (`auction_id`) REFERENCES `auction` (`auction_id`),
  CONSTRAINT `fk_notifications_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
