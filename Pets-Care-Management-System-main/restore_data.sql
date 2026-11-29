-- ==========================================================
-- Pets Care Management System - SAFE DATA RESTORE SCRIPT
-- Uses INSERT IGNORE to avoid duplicate errors
-- ==========================================================

USE petscare;
SET FOREIGN_KEY_CHECKS=0;

-- ✅ 1. Admin Data
INSERT IGNORE INTO Admins (AdminID, FirstName, LastName, Username, Password, Phone, Gender, Age) VALUES 
(1, 'Super', 'Admin', 'admin', 'admin123', '01711122233', 'M', 35);

-- ✅ 2. Customer Data
INSERT IGNORE INTO Customer (CustomerID, FirstName, LastName, Username, Password, Email, Phone, Gender) VALUES 
(1, 'Afroza', 'Ahmed', 'customer1', 'pass123', 'cust1@example.com', '01811100001', 'F'),
(2, 'Tasnim', 'Das', 'customer2', 'pass123', 'cust2@example.com', '01811100002', 'F'),
(3, 'Sabbir', 'Roy', 'customer3', 'pass123', 'cust3@example.com', '01811100003', 'M'),
(4, 'Sajid', 'Islam', 'customer4', 'pass123', 'cust4@example.com', '01811100004', 'M'),
(5, 'Rony', 'Ahmed', 'customer5', 'pass123', 'cust5@example.com', '01811100005', 'M'),
(6, 'Riya', 'Rahman', 'customer6', 'pass123', 'cust6@example.com', '01811100006', 'F'),
(7, 'Rayhan', 'Miah', 'customer7', 'pass123', 'cust7@example.com', '01811100007', 'M'),
(8, 'Jannat', 'Roy', 'customer8', 'pass123', 'cust8@example.com', '01811100008', 'F'),
(9, 'Ritu', 'Ahmed', 'customer9', 'pass123', 'cust9@example.com', '01811100009', 'F'),
(10, 'Maria', 'Roy', 'customer10', 'pass123', 'cust10@example.com', '01811100010', 'F'),
(11, 'Nusrat', 'Khan', 'customer11', 'pass123', 'cust11@example.com', '01811100011', 'F'),
(12, 'Ritu', 'Hossain', 'customer12', 'pass123', 'cust12@example.com', '01811100012', 'F'),
(13, 'Farhana', 'Miah', 'customer13', 'pass123', 'cust13@example.com', '01811100013', 'F'),
(14, 'Anika', 'Ahmed', 'customer14', 'pass123', 'cust14@example.com', '01811100014', 'F'),
(15, 'Tanzim', 'Roy', 'customer15', 'pass123', 'cust15@example.com', '01811100015', 'M'),
(16, 'Sohel', 'Das', 'customer16', 'pass123', 'cust16@example.com', '01811100016', 'M'),
(17, 'Afroza', 'Hossain', 'customer17', 'pass123', 'cust17@example.com', '01811100017', 'F'),
(18, 'Sakib', 'Ahmed', 'customer18', 'pass123', 'cust18@example.com', '01811100018', 'M'),
(19, 'Parvez', 'Uddin', 'customer19', 'pass123', 'cust19@example.com', '01811100019', 'M'),
(20, 'Riya', 'Rahman', 'customer20', 'pass123', 'cust20@example.com', '01811100020', 'F'),
(21, 'Mim', 'Islam', 'customer21', 'pass123', 'cust21@example.com', '01811100021', 'F'),
(22, 'Jannat', 'Rahman', 'customer22', 'pass123', 'cust22@example.com', '01811100022', 'F');

-- ✅ 3. Employee Data (Doctors)
INSERT IGNORE INTO Employee (EmployeeID, AdminID, FirstName, LastName, Username, Password, Role, Specialty, Phone, Gender, Age, Salary, WorkingHours, Location) VALUES 
(1, 1, 'Rupa', 'Doctor', 'rupa', '1234', 'Doctor', 'Surgeon', '01911122233', 'F', 28, 50000, 8, 'Dhaka'),
(2, 1, 'Farzana', 'Chowdhury', 'emp1', 'pass123', 'Doctor', 'Dermatologist', '01911100001', 'F', 27, 31768, 9, 'Mymensingh'),
(3, 1, 'Sabbir', 'Miah', 'emp2', 'pass123', 'Doctor', 'Cardiologist', '01911100002', 'M', 56, 35435, 11, 'Khulna'),
(4, 1, 'Sajid', 'Uddin', 'emp3', 'pass123', 'Doctor', 'General Vet', '01911100003', 'M', 51, 49673, 7, 'Rangpur'),
(5, 1, 'Puja', 'Islam', 'emp4', 'pass123', 'Doctor', 'Surgeon', '01911100004', 'F', 59, 42882, 11, 'Rangpur'),
(6, 1, 'Nabil', 'Hasan', 'emp5', 'pass123', 'Doctor', 'Dermatologist', '01911100005', 'M', 50, 76578, 12, 'Khulna'),
(7, 1, 'Sohel', 'Uddin', 'emp6', 'pass123', 'Doctor', 'Cardiologist', '01911100006', 'M', 58, 46047, 9, 'Sylhet'),
(8, 1, 'Arif', 'Saha', 'emp7', 'pass123', 'Doctor', 'Surgeon', '01911100007', 'M', 48, 32756, 7, 'Dhaka'),
(9, 1, 'Sakib', 'Saha', 'emp8', 'pass123', 'Doctor', 'Dermatologist', '01911100008', 'M', 36, 77702, 6, 'Rangpur'),
(10, 1, 'Tasnim', 'Rahman', 'emp9', 'pass123', 'Doctor', 'Dermatologist', '01911100009', 'F', 53, 44099, 7, 'Sylhet'),
(11, 1, 'Brishti', 'Uddin', 'emp10', 'pass123', 'Doctor', 'Dermatologist', '01911100010', 'F', 35, 58901, 10, 'Sylhet'),
(12, 1, 'Ratul', 'Islam', 'emp11', 'pass123', 'Doctor', 'Cardiologist', '01911100011', 'M', 59, 43668, 7, 'Chittagong'),
(13, 1, 'Rafi', 'Saha', 'emp12', 'pass123', 'Doctor', 'Cardiologist', '01911100012', 'M', 60, 32728, 8, 'Barisal'),
(14, 1, 'Siam', 'Uddin', 'emp13', 'pass123', 'Doctor', 'Dermatologist', '01911100013', 'M', 26, 33092, 10, 'Barisal'),
(15, 1, 'Ritu', 'Roy', 'emp14', 'pass123', 'Doctor', 'Dermatologist', '01911100014', 'F', 38, 38107, 7, 'Dhaka'),
(16, 1, 'Towhid', 'Islam', 'emp15', 'pass123', 'Doctor', 'Cardiologist', '01911100015', 'M', 55, 59240, 10, 'Rangpur'),
(17, 1, 'Tanzim', 'Chowdhury', 'emp16', 'pass123', 'Staff', 'Management', '01911100016', 'M', 47, 78999, 8, 'Khulna'),
(18, 1, 'Mim', 'Rahman', 'emp17', 'pass123', 'Staff', 'Management', '01911100017', 'F', 59, 47115, 10, 'Khulna'),
(19, 1, 'Ashik', 'Das', 'emp18', 'pass123', 'Staff', 'Management', '01911100018', 'M', 30, 66912, 11, 'Barisal'),
(20, 1, 'Afroza', 'Uddin', 'emp19', 'pass123', 'Staff', 'Management', '01911100019', 'F', 58, 33611, 12, 'Mymensingh'),
(21, 1, 'Sajid', 'Das', 'emp20', 'pass123', 'Staff', 'Management', '01911100020', 'M', 44, 57241, 9, 'Dhaka'),
(22, 1, 'Sajid', 'Uddin', 'emp21', 'pass123', 'Staff', 'Management', '01911100021', 'M', 50, 69186, 6, 'Khulna'),
(23, 1, 'Fahim', 'Islam', 'emp22', 'pass123', 'Staff', 'Management', '01911100022', 'M', 33, 67005, 12, 'Chittagong');

-- ✅ 4. Rescue Team Data
INSERT IGNORE INTO RescueTeam (RescueID, FirstName, LastName, Username, Password, Phone, Location, Status) VALUES 
(1, 'Rescue', 'One', 'rescue_main', '1234', '01611122233', 'Dhaka', 'Active'),
(2, 'Sabrina', 'Hasan', 'rescue1', 'pass123', '01611100001', 'Khulna', 'On Mission'),
(3, 'Riya', 'Chowdhury', 'rescue2', 'pass123', '01611100002', 'Mymensingh', 'Off Duty'),
(4, 'Shahadat', 'Saha', 'rescue3', 'pass123', '01611100003', 'Sylhet', 'Active'),
(5, 'Sabrina', 'Miah', 'rescue4', 'pass123', '01611100004', 'Rangpur', 'On Mission'),
(6, 'Afroza', 'Rahman', 'rescue5', 'pass123', '01611100005', 'Barisal', 'Off Duty'),
(7, 'Siam', 'Chowdhury', 'rescue6', 'pass123', '01611100006', 'Barisal', 'On Mission'),
(8, 'Rafi', 'Islam', 'rescue7', 'pass123', '01611100007', 'Rangpur', 'On Mission'),
(9, 'Fatema', 'Roy', 'rescue8', 'pass123', '01611100008', 'Mymensingh', 'On Mission'),
(10, 'Farzana', 'Ahmed', 'rescue9', 'pass123', '01611100009', 'Mymensingh', 'On Mission'),
(11, 'Farhana', 'Chowdhury', 'rescue10', 'pass123', '01611100010', 'Chittagong', 'Active'),
(12, 'Tanzim', 'Ahmed', 'rescue11', 'pass123', '01611100011', 'Barisal', 'On Mission'),
(13, 'Nabil', 'Chowdhury', 'rescue12', 'pass123', '01611100012', 'Sylhet', 'Off Duty'),
(14, 'Hasan', 'Das', 'rescue13', 'pass123', '01611100013', 'Rajshahi', 'Active'),
(15, 'Jannat', 'Chowdhury', 'rescue14', 'pass123', '01611100014', 'Rangpur', 'On Mission'),
(16, 'Sumaiya', 'Roy', 'rescue15', 'pass123', '01611100015', 'Dhaka', 'Off Duty'),
(17, 'Ritu', 'Saha', 'rescue16', 'pass123', '01611100016', 'Chittagong', 'Active'),
(18, 'Jannat', 'Das', 'rescue17', 'pass123', '01611100017', 'Sylhet', 'Off Duty'),
(19, 'Hasan', 'Chowdhury', 'rescue18', 'pass123', '01611100018', 'Sylhet', 'Active'),
(20, 'Nadia', 'Islam', 'rescue19', 'pass123', '01611100019', 'Sylhet', 'On Mission'),
(21, 'Parvez', 'Das', 'rescue20', 'pass123', '01611100020', 'Rajshahi', 'Active'),
(22, 'Nabil', 'Miah', 'rescue21', 'pass123', '01611100021', 'Rajshahi', 'Active'),
(23, 'Arif', 'Islam', 'rescue22', 'pass123', '01611100022', 'Khulna', 'On Mission');

-- ✅ 5. Pet Data
INSERT IGNORE INTO Pet (PetID, AdminID, PetName, Species, PetType, Age, Price, ImagePath) VALUES 
(1, 1, 'Pet1', 'Rabbit', 'Rabbit', '2 months', 1215, 'default.jpg'),
(2, 1, 'Pet2', 'Bird', 'Bird', '1 months', 1375, 'default.jpg'),
(3, 1, 'Pet3', 'Dog', 'Dog', '1 months', 2449, 'default.jpg'),
(4, 1, 'Pet4', 'Dog', 'Dog', '2 months', 3789, 'default.jpg'),
(5, 1, 'Pet5', 'Cat', 'Cat', '4 months', 3711, 'default.jpg'),
(6, 1, 'Pet6', 'Cat', 'Cat', '1 months', 1888, 'default.jpg'),
(7, 1, 'Pet7', 'Hamster', 'Hamster', '1 months', 4495, 'default.jpg'),
(8, 1, 'Pet8', 'Bird', 'Bird', '2 months', 1904, 'default.jpg'),
(9, 1, 'Pet9', 'Bird', 'Bird', '4 months', 2796, 'default.jpg'),
(10, 1, 'Pet10', 'Bird', 'Bird', '5 months', 4750, 'default.jpg'),
(11, 1, 'Pet11', 'Cat', 'Cat', '2 months', 3176, 'default.jpg'),
(12, 1, 'Pet12', 'Hamster', 'Hamster', '2 months', 4720, 'default.jpg'),
(13, 1, 'Pet13', 'Hamster', 'Hamster', '3 months', 4338, 'default.jpg'),
(14, 1, 'Pet14', 'Dog', 'Dog', '5 months', 1037, 'default.jpg'),
(15, 1, 'Pet15', 'Hamster', 'Hamster', '3 months', 3917, 'default.jpg'),
(16, 1, 'Pet16', 'Dog', 'Dog', '4 months', 2115, 'default.jpg'),
(17, 1, 'Pet17', 'Hamster', 'Hamster', '5 months', 1519, 'default.jpg'),
(18, 1, 'Pet18', 'Cat', 'Cat', '4 months', 2615, 'default.jpg'),
(19, 1, 'Pet19', 'Rabbit', 'Rabbit', '3 months', 4913, 'default.jpg'),
(20, 1, 'Pet20', 'Dog', 'Dog', '3 months', 1357, 'default.jpg'),
(21, 1, 'Pet21', 'Dog', 'Dog', '2 months', 4541, 'default.jpg'),
(22, 1, 'Pet22', 'Hamster', 'Hamster', '3 months', 3199, 'default.jpg');

-- ✅ 6. Product Data
INSERT IGNORE INTO Products (ProductID, Name, Category, Price, Quantity, Description) VALUES 
(1, 'Premium Hamster Food 1', 'Food', 2169, 20, 'High quality nutritional food'),
(2, 'Premium Hamster Food 2', 'Food', 1450, 10, 'High quality nutritional food'),
(3, 'Premium Dog Food 3', 'Food', 979, 60, 'High quality nutritional food'),
(4, 'Premium Bird Food 4', 'Food', 1802, 55, 'High quality nutritional food'),
(5, 'Premium Rabbit Food 5', 'Food', 2818, 43, 'High quality nutritional food'),
(6, 'Premium Bird Food 6', 'Food', 2880, 100, 'High quality nutritional food'),
(7, 'Premium Dog Food 7', 'Food', 2715, 30, 'High quality nutritional food'),
(8, 'Premium Hamster Food 8', 'Food', 1438, 25, 'High quality nutritional food'),
(9, 'Premium Rabbit Food 9', 'Food', 1737, 35, 'High quality nutritional food'),
(10, 'Premium Rabbit Food 10', 'Food', 2234, 26, 'High quality nutritional food'),
(11, 'Premium Cat Food 11', 'Food', 757, 72, 'High quality nutritional food'),
(12, 'Premium Dog Food 12', 'Food', 991, 95, 'High quality nutritional food'),
(13, 'Premium Rabbit Food 13', 'Food', 1854, 63, 'High quality nutritional food'),
(14, 'Premium Rabbit Food 14', 'Food', 2776, 23, 'High quality nutritional food'),
(15, 'Premium Cat Food 15', 'Food', 575, 72, 'High quality nutritional food'),
(16, 'Premium Dog Food 16', 'Food', 2991, 68, 'High quality nutritional food'),
(17, 'Premium Bird Food 17', 'Food', 1171, 61, 'High quality nutritional food'),
(18, 'Premium Dog Food 18', 'Food', 1665, 31, 'High quality nutritional food'),
(19, 'Premium Bird Food 19', 'Food', 623, 37, 'High quality nutritional food'),
(20, 'Premium Dog Food 20', 'Food', 637, 35, 'High quality nutritional food'),
(21, 'Premium Rabbit Food 21', 'Food', 1806, 63, 'High quality nutritional food'),
(22, 'Premium Bird Food 22', 'Food', 1770, 31, 'High quality nutritional food');

-- ✅ 7. Orders Data
INSERT IGNORE INTO Orders (OrderID, CustomerName, Phone, Location, Items, TotalAmount, Status, PaymentMethod, PaymentStatus) VALUES 
(1, 'Farhana Rahman', '01700100001', 'Dhaka', '[{"name":"Food","price":500,"quantity":2}]', 3166, 'Pending', 'COD', 'Pending'),
(2, 'Hasan Roy', '01700100002', 'Chittagong', '[{"name":"Food","price":500,"quantity":2}]', 2094, 'Delivered', 'COD', 'Pending'),
(3, 'Tanzim Rahman', '01700100003', 'Dhaka', '[{"name":"Food","price":500,"quantity":2}]', 4989, 'Pending', 'SSLCommerz', 'Paid'),
(4, 'Sadia Rahman', '01700100004', 'Barisal', '[{"name":"Food","price":500,"quantity":2}]', 3910, 'Delivered', 'SSLCommerz', 'Pending'),
(5, 'Ritu Uddin', '01700100005', 'Khulna', '[{"name":"Food","price":500,"quantity":2}]', 2441, 'Pending', 'COD', 'Pending'),
(6, 'Afroza Rahman', '01700100006', 'Mymensingh', '[{"name":"Food","price":500,"quantity":2}]', 2557, 'Cancelled', 'COD', 'Paid'),
(7, 'Sadia Khan', '01700100007', 'Rajshahi', '[{"name":"Food","price":500,"quantity":2}]', 3204, 'Pending', 'SSLCommerz', 'Pending'),
(8, 'Nabil Roy', '01700100008', 'Mymensingh', '[{"name":"Food","price":500,"quantity":2}]', 3668, 'Delivered', 'COD', 'Pending'),
(9, 'Sujon Chowdhury', '01700100009', 'Chittagong', '[{"name":"Food","price":500,"quantity":2}]', 2226, 'Pending', 'SSLCommerz', 'Pending'),
(10, 'Tania Uddin', '01700100010', 'Mymensingh', '[{"name":"Food","price":500,"quantity":2}]', 3887, 'Pending', 'COD', 'Pending'),
(11, 'Afroza Islam', '01700100011', 'Rangpur', '[{"name":"Food","price":500,"quantity":2}]', 1681, 'Cancelled', 'COD', 'Pending'),
(12, 'Jannat Hasan', '01700100012', 'Barisal', '[{"name":"Food","price":500,"quantity":2}]', 2414, 'Pending', 'SSLCommerz', 'Paid'),
(13, 'Jannat Islam', '01700100013', 'Mymensingh', '[{"name":"Food","price":500,"quantity":2}]', 2218, 'Cancelled', 'COD', 'Paid'),
(14, 'Hasan Uddin', '01700100014', 'Khulna', '[{"name":"Food","price":500,"quantity":2}]', 2961, 'Pending', 'COD', 'Pending'),
(15, 'Mehedi Ahmed', '01700100015', 'Rangpur', '[{"name":"Food","price":500,"quantity":2}]', 990, 'Delivered', 'SSLCommerz', 'Paid'),
(16, 'Ashik Roy', '01700100016', 'Dhaka', '[{"name":"Food","price":500,"quantity":2}]', 772, 'Cancelled', 'SSLCommerz', 'Pending'),
(17, 'Mehedi Hasan', '01700100017', 'Rangpur', '[{"name":"Food","price":500,"quantity":2}]', 3855, 'Cancelled', 'SSLCommerz', 'Paid'),
(18, 'Fahim Hossain', '01700100018', 'Rajshahi', '[{"name":"Food","price":500,"quantity":2}]', 4227, 'Cancelled', 'COD', 'Paid'),
(19, 'Siam Miah', '01700100019', 'Rajshahi', '[{"name":"Food","price":500,"quantity":2}]', 2746, 'Cancelled', 'COD', 'Pending'),
(20, 'Sajid Islam', '01700100020', 'Mymensingh', '[{"name":"Food","price":500,"quantity":2}]', 4102, 'Delivered', 'COD', 'Paid'),
(21, 'Nadia Miah', '01700100021', 'Dhaka', '[{"name":"Food","price":500,"quantity":2}]', 2041, 'Cancelled', 'SSLCommerz', 'Paid'),
(22, 'Fatema Saha', '01700100022', 'Dhaka', '[{"name":"Food","price":500,"quantity":2}]', 809, 'Cancelled', 'SSLCommerz', 'Pending');

-- ✅ 8. Emergency Application Data
INSERT IGNORE INTO EmergencyApplication (EmergencyAppID, AssignedRescueID, ApplicantName, Phone, AnimalCategory, Description, Location, Area) VALUES 
(1, 2, 'Puja Hossain', '01511100001', 'Bird', 'Injured animal found on the street', 'Barisal', 'Downtown'),
(2, 12, 'Sabbir Chowdhury', '01511100002', 'Hamster', 'Injured animal found on the street', 'Rajshahi', 'Downtown'),
(3, 1, 'Shuvo Ahmed', '01511100003', 'Rabbit', 'Injured animal found on the street', 'Mymensingh', 'Downtown'),
(4, 14, 'Sohel Uddin', '01511100004', 'Rabbit', 'Injured animal found on the street', 'Barisal', 'Downtown'),
(5, 4, 'Shahadat Hossain', '01511100005', 'Bird', 'Injured animal found on the street', 'Sylhet', 'Downtown'),
(6, 2, 'Sadia Islam', '01511100006', 'Dog', 'Injured animal found on the street', 'Chittagong', 'Downtown'),
(7, 20, 'Maria Roy', '01511100007', 'Hamster', 'Injured animal found on the street', 'Rajshahi', 'Downtown'),
(8, 7, 'Sharmin Chowdhury', '01511100008', 'Rabbit', 'Injured animal found on the street', 'Sylhet', 'Downtown'),
(9, 18, 'Ratul Hasan', '01511100009', 'Cat', 'Injured animal found on the street', 'Chittagong', 'Downtown'),
(10, 18, 'Sabrina Ahmed', '01511100010', 'Cat', 'Injured animal found on the street', 'Mymensingh', 'Downtown'),
(11, 14, 'Anika Hasan', '01511100011', 'Bird', 'Injured animal found on the street', 'Rajshahi', 'Downtown'),
(12, 8, 'Ratul Das', '01511100012', 'Hamster', 'Injured animal found on the street', 'Chittagong', 'Downtown'),
(13, 5, 'Ratul Saha', '01511100013', 'Cat', 'Injured animal found on the street', 'Sylhet', 'Downtown'),
(14, 13, 'Rony Das', '01511100014', 'Hamster', 'Injured animal found on the street', 'Barisal', 'Downtown'),
(15, 18, 'Ritu Khan', '01511100015', 'Cat', 'Injured animal found on the street', 'Mymensingh', 'Downtown'),
(16, 12, 'Arif Hasan', '01511100016', 'Bird', 'Injured animal found on the street', 'Barisal', 'Downtown'),
(17, 19, 'Fatema Rahman', '01511100017', 'Rabbit', 'Injured animal found on the street', 'Sylhet', 'Downtown'),
(18, 14, 'Sujon Islam', '01511100018', 'Bird', 'Injured animal found on the street', 'Barisal', 'Downtown'),
(19, 7, 'Zerin Ahmed', '01511100019', 'Rabbit', 'Injured animal found on the street', 'Mymensingh', 'Downtown'),
(20, 10, 'Jannat Ahmed', '01511100020', 'Bird', 'Injured animal found on the street', 'Sylhet', 'Downtown'),
(21, 11, 'Jannat Rahman', '01511100021', 'Rabbit', 'Injured animal found on the street', 'Chittagong', 'Downtown'),
(22, 7, 'Ratul Das', '01511100022', 'Rabbit', 'Injured animal found on the street', 'Barisal', 'Downtown');

-- ✅ 9. Treatment Data
INSERT IGNORE INTO Treatments (TreatmentID, EmergencyAppID, RescueID, DoctorID, Status, MedicineAssigned, Notes) VALUES 
(1, 1, 2, 1, 'Completed', 'Painkillers, Antibiotics', 'Patient is recovering well'),
(2, 2, 12, 2, 'Pending', 'Antiseptic Spray', 'Under observation'),
(3, 3, 1, 3, 'Completed', 'Vitamin C, Bandage', 'Rescued and treated successfully'),
(4, 4, 14, 4, 'Completed', 'Ointment', 'Minor injury treated'),
(5, 5, 4, 5, 'Pending', 'None', 'Awaiting doctor checkup');

SET FOREIGN_KEY_CHECKS=1;

SELECT 'Database restored successfully!' AS Status;
