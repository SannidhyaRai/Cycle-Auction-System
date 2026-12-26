-- Records when a sold cycle was handed over to its winner.
-- schema.sql already contains this change, so on a new database this changes nothing.

ALTER TABLE `auction` ADD COLUMN `handed_over_at` datetime DEFAULT NULL AFTER `winner_id`;
