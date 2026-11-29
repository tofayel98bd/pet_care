package com.petscare.service;

import com.petscare.dto.EmergencyDtos.*;
import com.petscare.entity.EmergencyApplication;
import com.petscare.entity.Employee;
import com.petscare.entity.RescueTeam;
import com.petscare.entity.Treatment;
import com.petscare.repository.EmergencyApplicationRepository;
import com.petscare.repository.EmployeeRepository;
import com.petscare.repository.RescueTeamRepository;
import com.petscare.repository.TreatmentRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class EmergencyV1Service {

    private final EmergencyApplicationRepository emergencyRepo;
    private final RescueTeamRepository rescueRepo;
    private final TreatmentRepository treatmentRepo;
    private final EmployeeRepository employeeRepo;
    private final RealtimeEventService realtimeEventService;
    private final AsyncSmsService asyncSmsService;

    public EmergencyV1Service(
            EmergencyApplicationRepository emergencyRepo,
            RescueTeamRepository rescueRepo,
            TreatmentRepository treatmentRepo,
            EmployeeRepository employeeRepo,
            RealtimeEventService realtimeEventService,
            AsyncSmsService asyncSmsService) {
        this.emergencyRepo = emergencyRepo;
        this.rescueRepo = rescueRepo;
        this.treatmentRepo = treatmentRepo;
        this.employeeRepo = employeeRepo;
        this.realtimeEventService = realtimeEventService;
        this.asyncSmsService = asyncSmsService;
    }

    @Transactional
    public EmergencyTrackResponse submit(SubmitEmergencyRequest req, Integer customerId) {
        RescueTeam assignedRescue = findBestRescue(req.area());

        EmergencyApplication app = new EmergencyApplication();
        app.setCustomerId(customerId);
        app.setApplicantName(req.applicantName().trim());
        app.setPhone(req.phone().trim());
        app.setAnimalCategory(req.animalCategory().trim());
        app.setDescription(req.description().trim());
        app.setLocation(req.location().trim());
        app.setArea(req.area().trim());
        app.setMediaKey(req.mediaKey());
        if (assignedRescue != null) {
            app.setAssignedRescueId(assignedRescue.getId());
        }
        EmergencyApplication savedApp = emergencyRepo.save(app);

        Treatment treatment = new Treatment();
        treatment.setEmergencyAppId(savedApp.getId());
        if (assignedRescue != null) {
            treatment.setRescueId(assignedRescue.getId());
            treatment.setStatus("Rescue Assigned");
        } else {
            treatment.setStatus("Emergency Submitted");
        }
        Treatment savedTreatment = treatmentRepo.save(treatment);
        realtimeEventService.publishEmergencyUpdate(savedApp.getId(), savedTreatment.getStatus(), "Emergency application created");
        if (assignedRescue != null && assignedRescue.getPhone() != null) {
            asyncSmsService.sendWithRetry(assignedRescue.getPhone(),
                    "PetsCare URGENT: New emergency #" + savedApp.getId() + " in " + savedApp.getArea());
        }

        return toTrackResponse(savedApp, savedTreatment, assignedRescue, null);
    }

    @Transactional(readOnly = true)
    public CursorPage<EmergencySummary> listByCustomer(Integer customerId, Integer cursor, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        List<EmergencyApplication> rows = emergencyRepo.findCursorByCustomerId(
                customerId, cursor, PageRequest.of(0, safeLimit + 1));
        return toCursorPage(rows, safeLimit);
    }

    @Transactional(readOnly = true)
    public CursorPage<EmergencySummary> listAll(Integer cursor, int limit) {
        int safeLimit = Math.min(Math.max(limit, 1), 50);
        List<EmergencyApplication> rows = emergencyRepo.findCursorAll(cursor, PageRequest.of(0, safeLimit + 1));
        return toCursorPage(rows, safeLimit);
    }

    @Transactional(readOnly = true)
    public EmergencyTrackResponse trackWithOwnershipCheck(Integer appId, Integer callerUserId, String callerRole) {
        EmergencyApplication app = emergencyRepo.findById(appId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency application not found"));

        Treatment treatment = treatmentRepo.findByEmergencyAppId(appId).orElse(null);

        boolean allowed = switch (callerRole) {
            case "ADMIN", "DOCTOR" -> true;
            case "CUSTOMER" -> callerUserId != null && callerUserId.equals(app.getCustomerId());
            case "RESCUE" -> callerUserId != null && (callerUserId.equals(app.getAssignedRescueId())
                    || (treatment != null && callerUserId.equals(treatment.getRescueId())));
            default -> false;
        };

        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have access to this application");
        }

        RescueTeam rescue = (treatment != null && treatment.getRescueId() != null)
                ? rescueRepo.findById(treatment.getRescueId()).orElse(null)
                : (app.getAssignedRescueId() != null ? rescueRepo.findById(app.getAssignedRescueId()).orElse(null) : null);

        Employee doctor = (treatment != null && treatment.getDoctorId() != null)
                ? employeeRepo.findById(treatment.getDoctorId()).orElse(null)
                : null;

        return toTrackResponse(app, treatment, rescue, doctor);
    }

    private RescueTeam findBestRescue(String area) {
        List<RescueTeam> rescues = rescueRepo.findByLocationContainingIgnoreCaseAndStatus(area, "Active");
        if (rescues.isEmpty()) {
            rescues = rescueRepo.findByLocationContainingIgnoreCaseAndStatus(area, "Available");
        }
        if (rescues.isEmpty()) {
            rescues = rescueRepo.findByLocationContainingIgnoreCaseAndStatus(area, "Off Duty");
        }
        if (rescues.isEmpty()) {
            rescues = rescueRepo.findAll().stream()
                    .filter(r -> "Active".equalsIgnoreCase(r.getStatus())
                            || "Available".equalsIgnoreCase(r.getStatus())
                            || "Off Duty".equalsIgnoreCase(r.getStatus()))
                    .toList();
        }
        return rescues.isEmpty() ? null : rescues.get(0);
    }

    private CursorPage<EmergencySummary> toCursorPage(List<EmergencyApplication> rows, int safeLimit) {
        boolean hasMore = rows.size() > safeLimit;
        List<EmergencyApplication> pageRows = hasMore ? rows.subList(0, safeLimit) : rows;
        List<EmergencySummary> items = pageRows.stream()
                .map(e -> new EmergencySummary(
                        e.getId(), e.getApplicantName(), e.getPhone(), e.getAnimalCategory(),
                        e.getDescription(), e.getLocation(), e.getArea(), e.getMediaKey(),
                        e.getAssignedRescueId(), e.getApplicationDate()))
                .toList();
        Integer nextCursor = hasMore && !pageRows.isEmpty() ? pageRows.get(pageRows.size() - 1).getId() : null;
        return new CursorPage<>(items, nextCursor, hasMore);
    }

    private EmergencyTrackResponse toTrackResponse(
            EmergencyApplication app, Treatment treatment, RescueTeam rescue, Employee doctor) {
        String rescueName = rescue != null ? rescue.getFirstName() + " " + rescue.getLastName() : "Pending Assignment";
        String rescuePhone = rescue != null ? rescue.getPhone() : null;
        String doctorName = doctor != null ? "Dr. " + doctor.getFirstName() + " " + doctor.getLastName() : "Pending Assignment";
        String doctorSpecialty = doctor != null ? doctor.getSpecialty() : null;

        return new EmergencyTrackResponse(
                app.getId(),
                app.getAnimalCategory(),
                app.getDescription(),
                app.getLocation(),
                app.getArea(),
                app.getMediaKey(),
                treatment != null ? treatment.getStatus() : "Emergency Submitted",
                rescueName,
                rescuePhone,
                doctorName,
                doctorSpecialty,
                treatment != null ? treatment.getMedicineAssigned() : null,
                treatment != null ? treatment.getNotes() : null,
                app.getApplicationDate(),
                treatment != null ? treatment.getLastUpdated() : null
        );
    }
}
