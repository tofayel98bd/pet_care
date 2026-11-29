package com.petscare.config;

import com.petscare.entity.Admin;
import com.petscare.entity.Customer;
import com.petscare.entity.Employee;
import com.petscare.entity.RescueTeam;
import com.petscare.repository.AdminRepository;
import com.petscare.repository.CustomerRepository;
import com.petscare.repository.EmployeeRepository;
import com.petscare.repository.RescueTeamRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds initial demo accounts with BCrypt hashes when the database starts clean.
 */
@Component
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final AdminRepository adminRepo;
    private final EmployeeRepository employeeRepo;
    private final RescueTeamRepository rescueRepo;
    private final CustomerRepository customerRepo;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            AdminRepository adminRepo,
            EmployeeRepository employeeRepo,
            RescueTeamRepository rescueRepo,
            CustomerRepository customerRepo,
            PasswordEncoder passwordEncoder) {
        this.adminRepo = adminRepo;
        this.employeeRepo = employeeRepo;
        this.rescueRepo = rescueRepo;
        this.customerRepo = customerRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminRepo.count() == 0) {
            Admin admin = new Admin();
            admin.setFirstName("System");
            admin.setLastName("Admin");
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setPhone("01700000000");
            admin.setGender("Other");
            admin.setAge(30);
            adminRepo.save(admin);
            log.info("Seeded default admin user");
        }

        if (employeeRepo.count() == 0) {
            Employee doc = new Employee();
            doc.setFirstName("Dr. Rupa");
            doc.setLastName("Rahman");
            doc.setUsername("rupa");
            doc.setPassword(passwordEncoder.encode("1234"));
            doc.setRole("Doctor");
            doc.setSpecialty("Veterinary Surgery");
            doc.setLocation("Dhaka");
            doc.setPhone("01711111111");
            employeeRepo.save(doc);
            log.info("Seeded default doctor user");
        }

        if (rescueRepo.count() == 0) {
            RescueTeam rescue = new RescueTeam();
            rescue.setFirstName("Rescue");
            rescue.setLastName("Team 1");
            rescue.setUsername("rescue1");
            rescue.setPassword(passwordEncoder.encode("1234"));
            rescue.setLocation("Dhaka");
            rescue.setStatus("Available");
            rescue.setPhone("01722222222");
            rescueRepo.save(rescue);
            log.info("Seeded default rescue user");
        }

        if (customerRepo.count() == 0) {
            Customer customer = new Customer();
            customer.setFirstName("Demo");
            customer.setLastName("Customer");
            customer.setUsername("customer1");
            customer.setPassword(passwordEncoder.encode("1234"));
            customer.setEmail("customer@petscare.local");
            customer.setPhone("01733333333");
            customerRepo.save(customer);
            log.info("Seeded default customer user");
        }
    }
}
