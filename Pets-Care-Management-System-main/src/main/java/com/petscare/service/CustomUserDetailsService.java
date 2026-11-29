package com.petscare.service;

import com.petscare.entity.Admin;
import com.petscare.entity.Customer;
import com.petscare.entity.Employee;
import com.petscare.entity.RescueTeam;
import com.petscare.repository.AdminRepository;
import com.petscare.repository.CustomerRepository;
import com.petscare.repository.EmployeeRepository;
import com.petscare.repository.RescueTeamRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;
    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final RescueTeamRepository rescueTeamRepository;

    public CustomUserDetailsService(
            AdminRepository adminRepository,
            EmployeeRepository employeeRepository,
            CustomerRepository customerRepository,
            RescueTeamRepository rescueTeamRepository) {
        this.adminRepository = adminRepository;
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.rescueTeamRepository = rescueTeamRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Optional<Admin> admin = adminRepository.findByUsername(username);
        if (admin.isPresent()) {
            return User.builder()
                    .username(admin.get().getUsername())
                    .password(admin.get().getPassword())
                    .roles("ADMIN")
                    .build();
        }

        Optional<Employee> employee = employeeRepository.findByUsername(username);
        if (employee.isPresent()) {
            return User.builder()
                    .username(employee.get().getUsername())
                    .password(employee.get().getPassword())
                    .roles("DOCTOR")
                    .build();
        }

        Optional<RescueTeam> rescue = rescueTeamRepository.findByUsername(username);
        if (rescue.isPresent()) {
            return User.builder()
                    .username(rescue.get().getUsername())
                    .password(rescue.get().getPassword())
                    .roles("RESCUE")
                    .build();
        }

        Optional<Customer> customer = customerRepository.findByUsername(username);
        if (customer.isPresent()) {
            return User.builder()
                    .username(customer.get().getUsername())
                    .password(customer.get().getPassword())
                    .roles("CUSTOMER")
                    .build();
        }

        throw new UsernameNotFoundException("User not found: " + username);
    }
}
