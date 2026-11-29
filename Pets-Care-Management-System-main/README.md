# Pets Care Management System - Version 2.0

## 🎉 Latest Updates (December 10, 2025)

### New Features:
- 💰 **Donation System** - Fully integrated with SSLCommerz payment gateway
- 📊 **Enhanced Admin Dashboard** - Real-time stats for Doctors, Rescue Teams, Recovered Pets, and Total Donations
- 🐾 **Improved Track Status** - Real-time application tracking with proper status synchronization
- 🙏 **Smart Thank You Pages** - Dynamic messages for donations vs shop orders
- ✅ **All Bug Fixes** - Resolved dashboard stats, status tracking, and payment flow issues

---

## 🚀 Quick Start Options

### Option 1: Docker (Recommended - Any OS)
**One-click setup for Windows & Mac:**
1. Install Docker Desktop
2. Run `START-DOCKER.bat` (Windows) or `./start-docker.sh` (Mac)
3. Open http://localhost:8080

📖 **Full Docker Guide:** See [DOCKER-README.md](DOCKER-README.md)

### Option 2: Local Development
**Requirements:** Java 17, Maven, MySQL 8.0

```bash
# 1. Configure database in application.properties
# 2. Run the application
mvn spring-boot:run
```

---

## 📦 What's Included

- **Emergency Rescue System** - 24/7 animal rescue coordination
- **Doctor Dashboard** - Treatment management and patient tracking
- **Rescue Team Dashboard** - Mission assignment and completion
- **Admin Panel** - Complete system oversight with analytics
- **E-Commerce Shop** - Pet products with secure payment
- **Adoption Platform** - Pet adoption management
- **Donation System** - Accept donations with payment integration
- **SMS Notifications** - Automatic SMS alerts for all stakeholders
- **Real-time Tracking** - Track emergency applications status

---

## 🔐 Default Credentials

### Admin Panel
- **Username:** `admin`
- **Password:** `admin123`
- **Access:** http://localhost:8080/admin.html

### Doctor Dashboard
- **Username:** `rupa`
- **Password:** `1234`
- **Access:** http://localhost:8080/doctor.html

### Rescue Dashboard
- **Username:** `rescue1`
- **Password:** `1234`
- **Access:** http://localhost:8080/rescue.html

---

## 🗄️ Database Configuration

### Docker Setup (Automatic):
- **Host:** `mysql` (internal) / `localhost:3307` (external)
- **Database:** `PetsCare`
- **User:** `petscare_user`
- **Password:** `petscare_pass`

### Local Development:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/PetsCare
spring.datasource.username=root
spring.datasource.password=yourpassword
```

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│         Spring Boot Backend             │
│  (Java 17 + Spring Data JPA)           │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
    ┌───▼──┐         ┌───▼────┐
    │MySQL │         │SSLCommerz│
    │  DB  │         │Payment   │
    └──────┘         └──────────┘
```

**Technology Stack:**
- **Backend:** Spring Boot 3.2.3, Java 17
- **Database:** MySQL 8.0
- **Frontend:** HTML, CSS, JavaScript
- **Payment:** SSLCommerz Integration
- **SMS:** Bulk SMS BD API
- **Containerization:** Docker & Docker Compose

---

## 📱 Features Overview

### For Customers:
- Submit emergency rescue requests
- Track application status in real-time
- Shop for pet products
- Apply for pet adoption
- Make donations to support the cause
- Receive SMS notifications

### For Doctors:
- View assigned emergency cases
- Manage treatments and prescriptions
- Request rescue team assistance
- Update case status
- Track patient recovery

### For Rescue Teams:
- View assigned missions
- Navigate to emergency locations
- Complete rescue operations
- Notify doctors of rescue completion

### For Admins:
- Dashboard with key metrics
- Manage users (doctors, rescuers)
- Oversee all operations
- View donation history
- Manage shop products
- Handle adoption requests
- Order management with approval system

---

## 🛠️ Development

### Project Structure:
```
src/
├── main/
│   ├── java/com/petscare/
│   │   ├── controller/     # REST API endpoints
│   │   ├── entity/         # Database models
│   │   ├── repository/     # Data access layer
│   │   ├── service/        # Business logic
│   │   ├── security/       # Authentication & authorization
│   │   └── utils/          # Helper utilities (SMS, etc.)
│   └── resources/
│       ├── static/         # HTML, CSS, JS files
│       └── application.properties
```

### Key Entities:
- `EmergencyApplication` - Rescue requests
- `Treatment` - Medical treatment records
- `Order` - Shop purchases
- `Donation` - Donation records (NEW)
- `AdoptionRequest` - Adoption applications
- `Employee` - Doctors and staff
- `RescueTeam` - Rescue personnel
- `Customer` - Registered users

---

## 🔄 Deployment

### Docker Deployment (Production-Ready):
```bash
# Build and start
docker-compose up -d --build

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

### Manual Deployment:
```bash
# Build JAR
mvn clean package -DskipTests

# Run
java -jar target/pets-care-system-1.0.0.jar
```

---

## 🧪 API Endpoints

### Public APIs:
- `POST /api/emergency/submit` - Submit rescue request
- `POST /api/track` - Track application status
- `GET /api/shop/products` - List products
- `POST /api/donation/init` - Initiate donation

### Admin APIs:
- `GET /api/admin/stats` - Dashboard statistics
- `GET /api/admin/orders` - List all orders
- `POST /api/admin/orders/{id}/approve` - Approve order

### Doctor APIs:
- `GET /api/doctor/{id}/cases` - Get assigned cases
- `POST /api/doctor/assign_medicine` - Prescribe treatment

### Rescue APIs:
- `GET /api/rescue/{id}/missions` - Get missions
- `POST /api/rescue/complete/{id}` - Complete rescue

---

## 📊 Database Schema

**New in v2.0:**
- `Donation` table for donation records

**Core Tables:**
- `EmergencyApplications` - Rescue requests
- `Treatment` - Treatment records
- `Employee` - Staff (doctors, admins)
- `RescueTeam` - Rescue personnel
- `Customer` - Users
- `Orders` - Shop orders
- `Products` - Shop inventory
- `AdoptionPets` - Available pets
- `AdoptionRequests` - Adoption applications
- `Donation` - Donation records (NEW)

---

## 🐛 Troubleshooting

### Common Issues:

**"Port 8080 already in use"**
```bash
# Change port in docker-compose.yml or kill process
lsof -ti:8080 | xargs kill -9
```

**"Database connection failed"**
- Check MySQL is running
- Verify credentials in `application.properties`
- Ensure database `PetsCare` exists

**"Payment gateway not working"**
- Verify SSLCommerz credentials in `PaymentConfig` table
- Check sandbox mode is enabled for testing

---

## 📞 Support & Contact

For issues or questions:
1. Check logs: `docker-compose logs -f app`
2. Review documentation: [DOCKER-README.md](DOCKER-README.md)
3. Database access: MySQL Workbench on `localhost:3307`

---

## 📄 License

This project is created for educational purposes.

---

**Version:** 2.0  
**Last Updated:** December 10, 2025  
**Platform:** Windows, Mac, Linux (via Docker)  
**Java Version:** 17  
**Spring Boot:** 3.2.3  
**MySQL:** 8.0
