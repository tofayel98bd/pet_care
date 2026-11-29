-- ============================================================================
-- V2__emergency_ownership_and_media.sql
-- Adds CustomerID ownership for IDOR protection, MediaKey for S3/R2 storage,
-- and Optimistic Locking version columns.
-- ============================================================================

ALTER TABLE EmergencyApplication
    ADD COLUMN CustomerID INT NULL,
    ADD COLUMN MediaKey VARCHAR(255) NULL,
    ADD INDEX idx_emergency_customer (CustomerID);

ALTER TABLE Products
    ADD COLUMN MediaKey VARCHAR(255) NULL,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE AdoptionPets
    ADD COLUMN MediaKey VARCHAR(255) NULL;

ALTER TABLE Employee
    ADD COLUMN MediaKey VARCHAR(255) NULL;

ALTER TABLE RescueTeam
    ADD COLUMN MediaKey VARCHAR(255) NULL;

ALTER TABLE Treatments
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE Orders
    ADD COLUMN CustomerID INT NULL,
    ADD COLUMN version BIGINT NOT NULL DEFAULT 0,
    ADD INDEX idx_orders_customer (CustomerID);
