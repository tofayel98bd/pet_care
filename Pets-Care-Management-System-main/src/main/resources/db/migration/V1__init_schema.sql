-- ============================================================================
-- V1__init_schema.sql
-- Clean Production Schema for Pets Care Management System
-- Engine: MySQL 8.0 (InnoDB, utf8mb4)
-- ============================================================================

CREATE TABLE IF NOT EXISTS Admins (
    AdminID INT NOT NULL AUTO_INCREMENT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    UserName VARCHAR(100) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(30),
    Gender VARCHAR(20),
    Age INT,
    PRIMARY KEY (AdminID),
    UNIQUE KEY uk_admins_username (UserName)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Customer (
    CustomerID INT NOT NULL AUTO_INCREMENT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    UserName VARCHAR(100) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(30),
    Email VARCHAR(150),
    Gender VARCHAR(20),
    PRIMARY KEY (CustomerID),
    UNIQUE KEY uk_customer_username (UserName),
    KEY idx_customer_email (Email),
    KEY idx_customer_phone (Phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Employee (
    EmployeeID INT NOT NULL AUTO_INCREMENT,
    AdminID INT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    UserName VARCHAR(100) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(30),
    Gender VARCHAR(20),
    Age INT,
    Role VARCHAR(50),
    Specialty VARCHAR(120),
    Location VARCHAR(255),
    Salary INT,
    WorkingHours INT,
    Photo LONGTEXT,
    PRIMARY KEY (EmployeeID),
    UNIQUE KEY uk_employee_username (UserName),
    KEY idx_employee_role (Role),
    CONSTRAINT fk_employee_admin FOREIGN KEY (AdminID) REFERENCES Admins(AdminID) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS RescueTeam (
    RescueID INT NOT NULL AUTO_INCREMENT,
    FirstName VARCHAR(100) NOT NULL,
    LastName VARCHAR(100) NOT NULL,
    UserName VARCHAR(100) NOT NULL,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(30),
    Location VARCHAR(255),
    Status VARCHAR(50),
    Photo LONGTEXT,
    PRIMARY KEY (RescueID),
    UNIQUE KEY uk_rescueteam_username (UserName),
    KEY idx_rescueteam_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS EmergencyApplication (
    EmergencyAppID INT NOT NULL AUTO_INCREMENT,
    ApplicantName VARCHAR(150) NOT NULL,
    Phone VARCHAR(30) NOT NULL,
    AnimalCategory VARCHAR(80),
    Description VARCHAR(500),
    Location VARCHAR(255),
    Area VARCHAR(120),
    ImageBase64 LONGTEXT,
    AssignedRescueID INT,
    ApplicationDate DATETIME(6),
    PRIMARY KEY (EmergencyAppID),
    KEY idx_emergency_phone (Phone),
    KEY idx_emergency_date (ApplicationDate DESC),
    KEY idx_emergency_rescue (AssignedRescueID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Treatments (
    TreatmentID INT NOT NULL AUTO_INCREMENT,
    EmergencyAppID INT NOT NULL,
    RescueID INT,
    DoctorID INT,
    Status VARCHAR(80),
    MedicineAssigned VARCHAR(255),
    Notes VARCHAR(500),
    LastUpdated DATETIME(6),
    PRIMARY KEY (TreatmentID),
    KEY idx_treatments_emergency (EmergencyAppID),
    KEY idx_treatments_doctor (DoctorID),
    KEY idx_treatments_rescue (RescueID),
    KEY idx_treatments_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Medicines (
    MedicineID INT NOT NULL AUTO_INCREMENT,
    Name VARCHAR(150) NOT NULL,
    Type VARCHAR(100) NOT NULL,
    DosageInfo VARCHAR(255),
    PRIMARY KEY (MedicineID),
    KEY idx_medicines_name (Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Products (
    ProductID INT NOT NULL AUTO_INCREMENT,
    Name VARCHAR(150) NOT NULL,
    Category VARCHAR(100) NOT NULL,
    Price DOUBLE NOT NULL,
    Quantity INT NOT NULL,
    ImageBase64 LONGTEXT,
    Description VARCHAR(500),
    AddedDate DATETIME(6),
    PRIMARY KEY (ProductID),
    KEY idx_products_category (Category),
    KEY idx_products_added (AddedDate DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Orders (
    OrderID INT NOT NULL AUTO_INCREMENT,
    CustomerName VARCHAR(150),
    Phone VARCHAR(30),
    Location VARCHAR(255),
    Items LONGTEXT,
    TotalAmount DOUBLE NOT NULL,
    Status VARCHAR(50),
    OrderDate DATETIME(6),
    TransactionID VARCHAR(120),
    PaymentMethod VARCHAR(50),
    PaymentStatus VARCHAR(50),
    PRIMARY KEY (OrderID),
    KEY idx_orders_tx (TransactionID),
    KEY idx_orders_date (OrderDate DESC),
    KEY idx_orders_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS AdoptionPets (
    AdoptionPetID INT NOT NULL AUTO_INCREMENT,
    Name VARCHAR(120) NOT NULL,
    Category VARCHAR(80) NOT NULL,
    Description VARCHAR(500),
    ImageBase64 LONGTEXT,
    OriginalTreatmentID INT,
    Status VARCHAR(50),
    AddedDate DATETIME(6),
    PRIMARY KEY (AdoptionPetID),
    KEY idx_adoptionpets_status (Status),
    KEY idx_adoptionpets_category (Category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS AdoptionRequests (
    RequestID INT NOT NULL AUTO_INCREMENT,
    PetID INT NOT NULL,
    ApplicantName VARCHAR(150) NOT NULL,
    Phone VARCHAR(30) NOT NULL,
    Email VARCHAR(150),
    Reason VARCHAR(500),
    Status VARCHAR(50),
    RequestDate DATETIME(6),
    PRIMARY KEY (RequestID),
    KEY idx_adoptionreq_pet (PetID),
    KEY idx_adoptionreq_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Donation (
    DonationID INT NOT NULL AUTO_INCREMENT,
    DonorName VARCHAR(150),
    Phone VARCHAR(30),
    Amount DOUBLE,
    Purpose VARCHAR(255),
    TransactionID VARCHAR(120),
    Status VARCHAR(50),
    Date DATETIME(6),
    PRIMARY KEY (DonationID),
    KEY idx_donation_tx (TransactionID),
    KEY idx_donation_status (Status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS PaymentConfig (
    id INT NOT NULL AUTO_INCREMENT,
    StoreId VARCHAR(150),
    StorePassword VARCHAR(255),
    IsLive BIT(1),
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS Pet (
    PetID INT NOT NULL AUTO_INCREMENT,
    AdminID INT NOT NULL,
    Age VARCHAR(50) NOT NULL,
    ImagePath VARCHAR(255) NOT NULL,
    Pet_Name VARCHAR(120) NOT NULL,
    Pet_Type VARCHAR(80) NOT NULL,
    Price DOUBLE NOT NULL,
    Species VARCHAR(100) NOT NULL,
    PRIMARY KEY (PetID),
    KEY idx_pet_admin (AdminID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Production Security, Idempotency, Payment Ledger & Push Tables
-- ============================================================================

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    token_hash VARCHAR(64) NOT NULL,
    username VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL,
    family_id VARCHAR(64) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_refresh_token_hash (token_hash),
    KEY idx_refresh_username (username),
    KEY idx_refresh_family (family_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS idempotency_keys (
    id BIGINT NOT NULL AUTO_INCREMENT,
    idempotency_key VARCHAR(128) NOT NULL,
    request_path VARCHAR(255) NOT NULL,
    request_hash VARCHAR(64) NOT NULL,
    response_status INT,
    response_body LONGTEXT,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    expires_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_idempotency_key_path (idempotency_key, request_path),
    KEY idx_idempotency_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payment_audit_logs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    transaction_id VARCHAR(120) NOT NULL,
    entity_type VARCHAR(30) NOT NULL,
    entity_id INT NOT NULL,
    previous_state VARCHAR(30),
    new_state VARCHAR(30) NOT NULL,
    amount DOUBLE NOT NULL,
    gateway_val_id VARCHAR(120),
    raw_payload JSON,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_audit_tx (transaction_id),
    KEY idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_subscriptions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL,
    endpoint VARCHAR(512) NOT NULL,
    p256dh VARCHAR(255) NOT NULL,
    auth VARCHAR(255) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_push_endpoint (endpoint),
    KEY idx_push_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
