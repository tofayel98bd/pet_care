-- ==========================================================
-- Pets Care Management System - Complex Queries & Composite Methods
-- Demonstrates Advanced Database Concepts for Academic Requirements
-- Fixed Table Name Mismatches for Schema Compatibility
-- ==========================================================

USE petscare;

-- ==========================================================
-- 1. BASIC & ADVANCED SQL QUERIES
-- ==========================================================

-- INSERT Query
INSERT INTO Customer (FirstName, LastName, Username, Password, Email, Phone, Gender) 
VALUES ('Test', 'User', 'testuser1', '12345', 'test@example.com', '01711122233', 'Male');

-- UPDATE Query (Fixed Table Name: Products)
UPDATE Products 
SET Price = Price * 0.90 
WHERE Category = 'Food'; -- Applies 10% discount to all food items

-- DELETE Query
DELETE FROM PaymentConfig WHERE IsLive = FALSE;

-- SELECT with WHERE, ORDER BY, LIMIT
SELECT FirstName, LastName, Phone 
FROM Employee 
WHERE Role = 'Doctor' 
ORDER BY Salary DESC 
LIMIT 5;

-- GROUP BY and Aggregate Functions (COUNT, AVG, SUM)
SELECT Location, COUNT(RescueID) as TotalRescueMembers
FROM RescueTeam 
GROUP BY Location
HAVING COUNT(RescueID) > 1;

-- INNER JOIN and LEFT JOIN
SELECT e.EmergencyAppID, e.ApplicantName, e.AnimalCategory, r.FirstName AS AssignedRescueName 
FROM EmergencyApplication e
LEFT JOIN RescueTeam r ON e.AssignedRescueID = r.RescueID;

SELECT o.CustomerName, o.TotalAmount, p.PetName 
FROM Orders o
INNER JOIN Customer c ON o.Phone = c.Phone
INNER JOIN Pet p ON p.Price <= o.TotalAmount
LIMIT 10;

-- SUBQUERIES
-- Find doctors whose salary is greater than the average salary of all employees
SELECT FirstName, LastName, Salary 
FROM Employee 
WHERE Role = 'Doctor' AND Salary > (SELECT AVG(Salary) FROM Employee);

-- ==========================================================
-- 2. COMPOSITE METHODS (VIEWS, PROCEDURES, TRIGGERS)
-- ==========================================================

-- ----------------------------------------------------------
-- A. VIEW: Emergency Treatment History
-- Fixed Table Name: Treatments
-- ----------------------------------------------------------
CREATE OR REPLACE VIEW View_Emergency_History AS
SELECT 
    ea.EmergencyAppID,
    ea.ApplicantName,
    ea.AnimalCategory,
    ea.ApplicationDate,
    t.Status AS TreatmentStatus,
    emp.FirstName AS DoctorName,
    r.FirstName AS RescueTeamName
FROM EmergencyApplication ea
LEFT JOIN Treatments t ON ea.EmergencyAppID = t.EmergencyAppID
LEFT JOIN Employee emp ON t.DoctorID = emp.EmployeeID
LEFT JOIN RescueTeam r ON ea.AssignedRescueID = r.RescueID;

-- Query the view:
-- SELECT * FROM View_Emergency_History WHERE TreatmentStatus = 'Completed';


-- ----------------------------------------------------------
-- B. STORED PROCEDURE: Place Order with Transaction & Business Logic
-- ----------------------------------------------------------
DELIMITER //
CREATE PROCEDURE Proc_PlaceOrder(
    IN p_CustomerName VARCHAR(150),
    IN p_Phone VARCHAR(20),
    IN p_Location VARCHAR(255),
    IN p_TotalAmount DOUBLE,
    IN p_Items LONGTEXT,
    IN p_PaymentMethod VARCHAR(50)
)
BEGIN
    -- Declare variables for transaction state
    DECLARE exit handler for sqlexception
    BEGIN
        -- Rollback if any error occurs (Data Integrity)
        ROLLBACK;
        SELECT 'Order Failed: Transaction Rolled Back due to an error.' AS Result;
    END;
    
    START TRANSACTION;
    
    -- Business Logic: Ensure total amount is valid
    IF p_TotalAmount <= 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Total Amount must be greater than zero.';
    END IF;

    -- Insert the Order
    INSERT INTO Orders (CustomerName, Phone, Location, Items, TotalAmount, Status, PaymentMethod, PaymentStatus)
    VALUES (p_CustomerName, p_Phone, p_Location, p_Items, p_TotalAmount, 'Pending', p_PaymentMethod, 'Pending');
    
    -- Check if it is a COD (Cash on Delivery), we could trigger other logic
    IF p_PaymentMethod = 'COD' THEN
        UPDATE Orders SET Status = 'Processing' WHERE OrderID = LAST_INSERT_ID();
    END IF;
    
    COMMIT;
    SELECT 'Order Placed Successfully!' AS Result;
END //
DELIMITER ;

-- Call the procedure:
-- CALL Proc_PlaceOrder('John Doe', '01711122233', 'Dhaka', 1500.00, '[{"Item":"Food"}]', 'COD');


-- ----------------------------------------------------------
-- C. TRIGGER: Prevent Duplicate Adoption Requests
-- Fixed Table Names: AdoptionRequests, AdoptionPets
-- ----------------------------------------------------------
DELIMITER //
CREATE TRIGGER Trig_Before_AdoptionRequest_Insert
BEFORE INSERT ON AdoptionRequests
FOR EACH ROW
BEGIN
    DECLARE pet_status VARCHAR(50);
    
    -- Find the current status of the requested pet
    SELECT Status INTO pet_status FROM AdoptionPets WHERE AdoptionPetID = NEW.PetID;
    
    -- Business Logic: Cannot request a pet that is already 'Adopted'
    IF pet_status = 'Adopted' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot place a request. This pet is already adopted.';
    END IF;
    
    -- System Complexity: Set default status automatically
    IF NEW.Status IS NULL THEN
        SET NEW.Status = 'Pending';
    END IF;
END //
DELIMITER ;

-- To test the trigger (assuming PetID 1 is 'Adopted'):
-- INSERT INTO AdoptionRequests (PetID, ApplicantName, Phone, Reason) VALUES (1, 'Jane', '01999', 'Test');