USE mydb;

ALTER TABLE `auction`
  ADD COLUMN `winner_id` int DEFAULT NULL;

ALTER TABLE `auction`
  ADD INDEX `fk_auction_winner` (`winner_id`);

ALTER TABLE `auction`
  ADD CONSTRAINT `fk_auction_winner`
  FOREIGN KEY (`winner_id`) REFERENCES `person` (`person_id`);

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
