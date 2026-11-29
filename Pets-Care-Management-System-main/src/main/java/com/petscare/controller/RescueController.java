package com.petscare.controller;

import com.petscare.entity.EmergencyApplication;
import com.petscare.entity.Employee;
import com.petscare.entity.RescueTeam;
import com.petscare.entity.Treatment;
import com.petscare.repository.EmergencyApplicationRepository;
import com.petscare.repository.EmployeeRepository;
import com.petscare.repository.RescueTeamRepository;
import com.petscare.repository.TreatmentRepository;
import com.petscare.utils.SMSService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
@RestController
@RequestMapping("/api/rescue")
public class RescueController {

    @Autowired
    private TreatmentRepository treatmentRepo;
    @Autowired
    private EmergencyApplicationRepository emergencyRepo;
    @Autowired
    private RescueTeamRepository rescueRepo;
    @Autowired
    private EmployeeRepository employeeRepo;

    @GetMapping("/{id}/missions")
    public List<Map<String, Object>> getMissions(@PathVariable("id") Integer rescueId) {
        List<Treatment> treatments = treatmentRepo.findByRescueId(rescueId);

        return treatments.stream()
                .<Map<String, Object>>map(t -> {
                    Optional<EmergencyApplication> appOpt = emergencyRepo.findById(t.getEmergencyAppId());
                    if (appOpt.isPresent()) {
                        EmergencyApplication app = appOpt.get();
                        Map<String, Object> map = new java.util.HashMap<>();
                        map.put("id", app.getId());
                        map.put("category", app.getAnimalCategory());
                        map.put("desc", app.getDescription() != null ? app.getDescription() : "");
                        map.put("location", app.getLocation() != null ? app.getLocation() : "");
                        map.put("area", app.getArea() != null ? app.getArea() : "");
                        map.put("phone", app.getPhone() != null ? app.getPhone() : "");
                        map.put("image", app.getImageBase64() != null ? app.getImageBase64() : "");
                        map.put("status", t.getStatus() != null ? t.getStatus() : "Assigned");
                        return map;
                    }
                    return null;
                })
                .filter(item -> item != null)
                .collect(Collectors.toList());
    }

    @PostMapping("/complete/{id}")
    public ResponseEntity<?> completeRescue(@PathVariable("id") Integer emergencyId) {
        try {
            Optional<Treatment> tOpt = treatmentRepo.findByEmergencyAppId(emergencyId);
            if (tOpt.isPresent()) {
                Treatment t = tOpt.get();

                // Get Rescue Member Name
                String rescueName = "Rescue Team";
                if (t.getRescueId() != null) {
                    Optional<RescueTeam> rOpt = rescueRepo.findById(t.getRescueId());
                    if (rOpt.isPresent()) {
                        rescueName = rOpt.get().getFirstName() + " " + rOpt.get().getLastName();
                    }
                }

                // 🩺 NOW assign a Doctor (rescue is done, hand off to doctor)
                Optional<EmergencyApplication> appOpt = emergencyRepo.findById(emergencyId);
                Employee assignedDoctor = null;
                if (appOpt.isPresent()) {
                    String category = appOpt.get().getAnimalCategory();
                    // Try to find doctor by specialty first, fallback to any doctor
                    List<Employee> doctors = employeeRepo.findByRoleAndSpecialty("Doctor", category);
                    if (doctors.isEmpty()) {
                        doctors = employeeRepo.findAll().stream()
                                .filter(e -> "Doctor".equalsIgnoreCase(e.getRole()))
                                .collect(Collectors.toList());
                    }
                    if (!doctors.isEmpty()) {
                        assignedDoctor = doctors.get(0);
                        t.setDoctorId(assignedDoctor.getId());
                        System.out.println("Doctor assigned after rescue: "
                                + assignedDoctor.getFirstName() + " " + assignedDoctor.getLastName());
                    }
                }

                // Update treatment status: Rescued → waiting for doctor
                t.setStatus("Awaiting Doctor");
                treatmentRepo.save(t);

                // Notify Doctor via SMS
                if (assignedDoctor != null) {
                    try {
                        String msg = "PetsCare: Rescue completed by " + rescueName +
                                ". Animal is ready for treatment. Emergency App #" + emergencyId;
                        SMSService.sendSMS(assignedDoctor.getPhone(), msg);
                        return ResponseEntity.ok(Map.of("success", true,
                                "message", "Mission completed! Dr. " + assignedDoctor.getFirstName() + " notified."));
                    } catch (Exception smsEx) {
                        System.err.println("SMS failed: " + smsEx.getMessage());
                    }
                }

                return ResponseEntity.ok(Map.of("success", true,
                        "message", "Mission completed! Doctor will be assigned shortly."));
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        return ResponseEntity.ok(Map.of("success", false, "message", "Error completing mission"));
    }
}
