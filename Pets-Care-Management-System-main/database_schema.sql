-- ==========================================================
-- Pets Care Management System - Database Schema Script
-- Normalized up to 3NF
-- Includes Primary Keys, Foreign Keys, and CHECK constraints
-- ==========================================================

CREATE DATABASE IF NOT EXISTS petscare;
USE petscare;

-- 1. Admin Table
CREATE TABLE IF NOT EXISTS Admins (
    AdminID INT AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(20),
    Gender VARCHAR(10),
    Age INT CHECK (Age >= 18)
);

-- 2. Customer Table
CREATE TABLE IF NOT EXISTS Customer (
    CustomerID INT AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    Email VARCHAR(100) UNIQUE,
    Phone VARCHAR(20),
    Gender VARCHAR(10)
);

-- 3. Employee Table (Doctors/Staff)
CREATE TABLE IF NOT EXISTS Employee (
    EmployeeID INT AUTO_INCREMENT PRIMARY KEY,
    AdminID INT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    Role VARCHAR(50) NOT NULL,
    Specialty VARCHAR(100),
    Phone VARCHAR(20),
    Gender VARCHAR(10),
    Age INT CHECK (Age >= 18),
    Salary INT,
    WorkingHours INT,
    Location VARCHAR(255),
    Photo LONGTEXT,
    FOREIGN KEY (AdminID) REFERENCES Admins(AdminID) ON DELETE SET NULL
);

-- 4. Rescue Team Table
CREATE TABLE IF NOT EXISTS RescueTeam (
    RescueID INT AUTO_INCREMENT PRIMARY KEY,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    Username VARCHAR(50) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(20),
    Location VARCHAR(255),
    Status VARCHAR(50) DEFAULT 'Active',
    Photo LONGTEXT
);

-- 5. Pet Table (Pets available for purchase)
CREATE TABLE IF NOT EXISTS Pet (
    PetID INT AUTO_INCREMENT PRIMARY KEY,
    AdminID INT,
    PetName VARCHAR(100) NOT NULL,
    Species VARCHAR(100),
    PetType VARCHAR(50),
    Age VARCHAR(50),
    Price DOUBLE NOT NULL CHECK (Price >= 0),
    ImagePath LONGTEXT,
    FOREIGN KEY (AdminID) REFERENCES Admins(AdminID) ON DELETE SET NULL
);

-- 6. Product Table (Shop items)
CREATE TABLE IF NOT EXISTS Products (
    ProductID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Category VARCHAR(100),
    Price DOUBLE NOT NULL CHECK (Price >= 0),
    Quantity INT NOT NULL CHECK (Quantity >= 0),
    Description TEXT,
    ImageBase64 LONGTEXT,
    AddedDate DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Orders Table
CREATE TABLE IF NOT EXISTS Orders (
    OrderID INT AUTO_INCREMENT PRIMARY KEY,
    CustomerName VARCHAR(150) NOT NULL,
    Phone VARCHAR(20) NOT NULL,
    Location VARCHAR(255) NOT NULL,
    Items LONGTEXT NOT NULL, -- Note: Stored as JSON snapshot
    TotalAmount DOUBLE NOT NULL CHECK (TotalAmount >= 0),
    Status VARCHAR(50) DEFAULT 'Pending',
    OrderDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    PaymentMethod VARCHAR(50),
    PaymentStatus VARCHAR(50) DEFAULT 'Pending',
    TransactionID VARCHAR(100)
);

-- 8. Emergency Application Table
CREATE TABLE IF NOT EXISTS EmergencyApplication (
    EmergencyAppID INT AUTO_INCREMENT PRIMARY KEY,
    AssignedRescueID INT,
    ApplicantName VARCHAR(150) NOT NULL,
    Phone VARCHAR(20) NOT NULL,
    AnimalCategory VARCHAR(100),
    Description TEXT,
    Location VARCHAR(255),
    Area VARCHAR(100),
    ImageBase64 LONGTEXT,
    ApplicationDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (AssignedRescueID) REFERENCES RescueTeam(RescueID) ON DELETE SET NULL
);

-- 9. Treatment Table
CREATE TABLE IF NOT EXISTS Treatments (
    TreatmentID INT AUTO_INCREMENT PRIMARY KEY,
    EmergencyAppID INT NOT NULL,
    RescueID INT,
    DoctorID INT,
    Status VARCHAR(50) DEFAULT 'Pending',
    MedicineAssigned TEXT,
    Notes TEXT,
    LastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (EmergencyAppID) REFERENCES EmergencyApplication(EmergencyAppID) ON DELETE CASCADE,
    FOREIGN KEY (RescueID) REFERENCES RescueTeam(RescueID) ON DELETE SET NULL,
    FOREIGN KEY (DoctorID) REFERENCES Employee(EmployeeID) ON DELETE SET NULL
);

-- 10. Adoption Pet Table (Rescued pets ready for adoption)
CREATE TABLE IF NOT EXISTS AdoptionPets (
    AdoptionPetID INT AUTO_INCREMENT PRIMARY KEY,
    OriginalTreatmentID INT,
    Name VARCHAR(100) NOT NULL,
    Category VARCHAR(100),
    Description TEXT,
    Status VARCHAR(50) DEFAULT 'Available',
    ImageBase64 LONGTEXT,
    AddedDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (OriginalTreatmentID) REFERENCES Treatments(TreatmentID) ON DELETE SET NULL
);

-- 11. Adoption Request Table
CREATE TABLE IF NOT EXISTS AdoptionRequests (
    RequestID INT AUTO_INCREMENT PRIMARY KEY,
    PetID INT NOT NULL,
    ApplicantName VARCHAR(150) NOT NULL,
    Phone VARCHAR(20) NOT NULL,
    Email VARCHAR(100),
    Reason TEXT,
    Status VARCHAR(50) DEFAULT 'Pending',
    RequestDate DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (PetID) REFERENCES AdoptionPets(AdoptionPetID) ON DELETE CASCADE
);

-- 12. Donation Table
CREATE TABLE IF NOT EXISTS Donation (
    DonationID INT AUTO_INCREMENT PRIMARY KEY,
    DonorName VARCHAR(150) NOT NULL,
    Phone VARCHAR(20),
    Amount DOUBLE NOT NULL CHECK (Amount > 0),
    Purpose VARCHAR(255),
    TransactionID VARCHAR(100),
    Status VARCHAR(50) DEFAULT 'Pending',
    Date DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 13. Medicine Table
CREATE TABLE IF NOT EXISTS Medicines (
    MedicineID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(150) NOT NULL,
    Type VARCHAR(100),
    DosageInfo VARCHAR(255)
);

-- 14. Payment Config Table
CREATE TABLE IF NOT EXISTS PaymentConfig (
    ConfigID INT AUTO_INCREMENT PRIMARY KEY,
    StoreID VARCHAR(100) NOT NULL,
    StorePassword VARCHAR(100) NOT NULL,
    IsLive BOOLEAN DEFAULT FALSE
);