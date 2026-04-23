-- ============================================================================
-- MIGRATION: Add Cycle Photos Table
-- ============================================================================
-- Run this script to add support for cycle photos
-- ============================================================================

CREATE TABLE IF NOT EXISTS Cycle_Photos (
  `photo_id` INT NOT NULL AUTO_INCREMENT,
  `Cycle_Cycle ID` INT NOT NULL,
  `photo_url` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`photo_id`),
  INDEX `fk_Cycle_Photos_Cycle_idx` (`Cycle_Cycle ID` ASC),
  CONSTRAINT `fk_Cycle_Photos_Cycle`
    FOREIGN KEY (`Cycle_Cycle ID`)
    REFERENCES Cycle (`Cycle ID`)
    ON DELETE CASCADE
    ON UPDATE NO ACTION
) ENGINE = InnoDB;