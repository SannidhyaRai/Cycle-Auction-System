USE mydb;

ALTER TABLE `auction`
  ADD COLUMN `ended_at` datetime DEFAULT NULL;

ALTER TABLE `auction`
  ADD COLUMN `ended_by` int DEFAULT NULL;

ALTER TABLE `auction`
  ADD INDEX `fk_auction_ended_by` (`ended_by`);

ALTER TABLE `auction`
  ADD CONSTRAINT `fk_auction_ended_by`
  FOREIGN KEY (`ended_by`) REFERENCES `person` (`person_id`);

ALTER TABLE `complaints`
  ADD COLUMN `admin_response` varchar(255) DEFAULT NULL;

ALTER TABLE `complaints`
  ADD COLUMN `resolved_at` timestamp NULL DEFAULT NULL;

ALTER TABLE `complaints`
  ADD COLUMN `resolved_by` int DEFAULT NULL;

ALTER TABLE `complaints`
  ADD INDEX `fk_complaints_resolved_by` (`resolved_by`);

ALTER TABLE `complaints`
  ADD CONSTRAINT `fk_complaints_resolved_by`
  FOREIGN KEY (`resolved_by`) REFERENCES `person` (`person_id`);
