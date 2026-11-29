package com.petscare.controller;

import com.petscare.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/stats")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStatsV1Controller {

    private final EmployeeRepository employeeRepo;
    private final RescueTeamRepository rescueRepo;
    private final EmergencyApplicationRepository emergencyRepo;
    private final TreatmentRepository treatmentRepo;
    private final OrderRepository orderRepo;
    private final DonationRepository donationRepo;
    private final AdoptionPetRepository adoptionPetRepo;

    public AdminStatsV1Controller(
            EmployeeRepository employeeRepo,
            RescueTeamRepository rescueRepo,
            EmergencyApplicationRepository emergencyRepo,
            TreatmentRepository treatmentRepo,
            OrderRepository orderRepo,
            DonationRepository donationRepo,
            AdoptionPetRepository adoptionPetRepo) {
        this.employeeRepo = employeeRepo;
        this.rescueRepo = rescueRepo;
        this.emergencyRepo = emergencyRepo;
        this.treatmentRepo = treatmentRepo;
        this.orderRepo = orderRepo;
        this.donationRepo = donationRepo;
        this.adoptionPetRepo = adoptionPetRepo;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> stats() {
        long doctors = employeeRepo.findAll().stream()
                .filter(e -> "Doctor".equalsIgnoreCase(e.getRole()))
                .count();
        long rescueTeams = rescueRepo.count();
        long emergencies = emergencyRepo.count();
        long recoveredPets = treatmentRepo.findAll().stream()
                .filter(t -> "Recovered".equalsIgnoreCase(t.getStatus())
                        || "Completed".equalsIgnoreCase(t.getStatus())
                        || "Moved to Adoption".equalsIgnoreCase(t.getStatus()))
                .count();
        long orders = orderRepo.count();
        double totalDonations = donationRepo.findAll().stream()
                .filter(d -> "Successful".equalsIgnoreCase(d.getStatus()) || "SUCCESS".equalsIgnoreCase(d.getStatus()))
                .mapToDouble(d -> d.getAmount() != null ? d.getAmount() : 0.0)
                .sum();
        long availablePets = adoptionPetRepo.findAll().stream()
                .filter(p -> "Available".equalsIgnoreCase(p.getStatus()))
                .count();

        return ResponseEntity.ok(Map.of(
                "totalDoctors", doctors,
                "totalRescueTeams", rescueTeams,
                "totalEmergencies", emergencies,
                "recoveredPets", recoveredPets,
                "totalOrders", orders,
                "totalDonations", totalDonations,
                "availableAdoptionPets", availablePets
        ));
    }
}
