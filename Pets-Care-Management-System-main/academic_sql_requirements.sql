-- ==========================================
-- ACADEMIC PROJECT REQUIREMENTS SQL SCRIPT
-- Fixed Column & Table Name Mismatches
-- ==========================================

USE petscare;

-- 1. DATA INTEGRITY (CONSTRAINTS)
-- Managed via DDL constraints in main schema file.

-- 2. COMPOSITE METHODS

-- A) VIEW (Data Abstraction)
-- Fixed Table Name: EmergencyApplication, Treatments
-- Fixed Column Name: EmergencyAppID
DROP VIEW IF EXISTS ActiveEmergenciesView;
CREATE VIEW ActiveEmergenciesView AS
SELECT 
    ea.EmergencyAppID, 
    ea.AnimalCategory, 
    ea.Location, 
    t.Status 
FROM EmergencyApplication ea
LEFT JOIN Treatments t ON ea.EmergencyAppID = t.EmergencyAppID
WHERE t.Status != 'Recovered' OR t.Status IS NULL;


-- B) TRIGGER (Business Logic)
-- Fixed Table Name: EmergencyApplication
-- Fixed Column Name: EmergencyAppID
DROP TRIGGER IF EXISTS AfterEmergencyAssignment;
DELIMITER //
CREATE TRIGGER AfterEmergencyAssignment
AFTER UPDATE ON EmergencyApplication
FOR EACH ROW
BEGIN
    IF NEW.AssignedRescueID IS NOT NULL AND OLD.AssignedRescueID IS NULL THEN
        INSERT INTO Treatments (EmergencyAppID, RescueID, Status)
        VALUES (NEW.EmergencyAppID, NEW.AssignedRescueID, 'Pending Assessment');
    END IF;
END //
DELIMITER ;


-- C) STORED PROCEDURE (Transactions & Business Logic)
-- Fixed Table Name: Orders
DROP PROCEDURE IF EXISTS ApproveOrder;
DELIMITER //
CREATE PROCEDURE ApproveOrder(IN param_orderID INT)
BEGIN
    START TRANSACTION;
    UPDATE Orders SET Status = 'Approved' WHERE OrderID = param_orderID;
    COMMIT;
END //
DELIMITER ;


-- 3. SYSTEM ROLES & PRIVILEGES (Security)
-- Create roles and assign privileges (MySQL 8.0 syntax)
DROP ROLE IF EXISTS 'AdminRole', 'DoctorRole';
CREATE ROLE 'AdminRole';
CREATE ROLE 'DoctorRole';

GRANT ALL PRIVILEGES ON petscare.* TO 'AdminRole';
GRANT SELECT, UPDATE ON petscare.Treatments TO 'DoctorRole';