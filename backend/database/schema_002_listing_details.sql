-- Upgrades databases created before listings stored their title, condition and year.
-- schema.sql already contains these changes, so on a new database this changes nothing.

ALTER TABLE `cycle` RENAME COLUMN `age` TO `model_year`;
ALTER TABLE `cycle` ADD COLUMN `title` varchar(100) DEFAULT NULL AFTER `cycle_id`;
ALTER TABLE `cycle` ADD COLUMN `cycle_condition` varchar(20) DEFAULT NULL AFTER `category`;
ALTER TABLE `cycle` MODIFY COLUMN `description` varchar(1000) DEFAULT NULL;
ALTER TABLE `notifications` MODIFY COLUMN `message` varchar(500) NOT NULL;
