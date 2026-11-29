package com.petscare.service;

import com.petscare.dto.RescueDoctorDtos.*;
import com.petscare.entity.EmergencyApplication;
import com.petscare.entity.Employee;
import com.petscare.entity.Treatment;
import com.petscare.repository.EmergencyApplicationRepository;
import com.petscare.repository.EmployeeRepository;
import com.petscare.repository.TreatmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class RescueDoctorV1Service {

    private final TreatmentRepository treatmentRepo;
    private final EmergencyApplicationRepository emergencyRepo;
    private final EmployeeRepository employeeRepo;
    private final RealtimeEventService realtimeEventService;

    public RescueDoctorV1Service(
            TreatmentRepository treatmentRepo,
            EmergencyApplicationRepository emergencyRepo,
            EmployeeRepository employeeRepo,
            RealtimeEventService realtimeEventService) {
        this.treatmentRepo = treatmentRepo;
        this.emergencyRepo = emergencyRepo;
        this.employeeRepo = employeeRepo;
        this.realtimeEventService = realtimeEventService;
    }

    @Transactional(readOnly = true)
    public List<CaseItemDto> getRescueMissions(Integer rescueId) {
        List<Treatment> treatments = treatmentRepo.findByRescueId(rescueId);
        return mapTreatmentsBatch(treatments);
    }

    @Transactional
    public CaseItemDto completeRescue(Integer emergencyAppId, Integer callerId, boolean isAdmin) {
        Treatment t = treatmentRepo.findByEmergencyAppId(emergencyAppId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Treatment record not found"));

        if (!isAdmin && !callerId.equals(t.getRescueId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to this rescue mission");
        }

        EmergencyApplication app = emergencyRepo.findById(emergencyAppId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency application not found"));

        if (t.getDoctorId() == null) {
            List<Employee> doctors = employeeRepo.findByRoleAndSpecialty("Doctor", app.getAnimalCategory());
            if (doctors.isEmpty()) {
                doctors = employeeRepo.findAll().stream()
                        .filter(e -> "Doctor".equalsIgnoreCase(e.getRole()))
                        .toList();
            }
            if (!doctors.isEmpty()) {
                t.setDoctorId(doctors.get(0).getId());
            }
        }

        t.setStatus("Awaiting Doctor");
        Treatment saved = treatmentRepo.save(t);
        realtimeEventService.publishEmergencyUpdate(emergencyAppId, saved.getStatus(), "Rescue completed");
        return toDto(saved, app);
    }

    @Transactional(readOnly = true)
    public List<CaseItemDto> getDoctorCases(Integer doctorId, boolean unassignedPool) {
        List<Treatment> treatments;
        if (unassignedPool) {
            treatments = treatmentRepo.findAllByOrderByIdDesc().stream()
                    .filter(t -> t.getDoctorId() == null
                            && !"Completed".equalsIgnoreCase(t.getStatus())
                            && !"Recovered".equalsIgnoreCase(t.getStatus()))
                    .toList();
        } else {
            treatments = treatmentRepo.findByDoctorId(doctorId);
        }
        return mapTreatmentsBatch(treatments);
    }

    @Transactional
    public CaseItemDto claimCase(Integer emergencyAppId, Integer doctorId) {
        Treatment t = treatmentRepo.findByEmergencyAppId(emergencyAppId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Treatment record not found"));

        if (t.getDoctorId() != null && !t.getDoctorId().equals(doctorId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Case already claimed by another doctor");
        }
        t.setDoctorId(doctorId);
        t.setStatus("Under Treatment");
        Treatment saved = treatmentRepo.save(t);

        EmergencyApplication app = emergencyRepo.findById(emergencyAppId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency application not found"));
        return toDto(saved, app);
    }

    @Transactional
    public CaseItemDto prescribe(Integer treatmentId, PrescribeRequest req, Integer callerId, boolean isAdmin) {
        Treatment t = treatmentRepo.findById(treatmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Treatment not found"));

        if (!isAdmin && !callerId.equals(t.getDoctorId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to this treatment");
        }

        t.setMedicineAssigned(req.medicineAssigned().trim());
        if (req.notes() != null) {
            t.setNotes(req.notes().trim());
        }
        if (req.status() != null && !req.status().isBlank()) {
            t.setStatus(req.status().trim());
        } else {
            t.setStatus("Under Treatment");
        }
        Treatment saved = treatmentRepo.save(t);
        realtimeEventService.publishEmergencyUpdate(saved.getEmergencyAppId(), saved.getStatus(), "Treatment updated");

        EmergencyApplication app = emergencyRepo.findById(saved.getEmergencyAppId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency application not found"));
        return toDto(saved, app);
    }

    @Transactional
    public CaseItemDto saveNotes(Integer treatmentId, NotesRequest req, Integer callerId, boolean isAdmin) {
        Treatment t = treatmentRepo.findById(treatmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Treatment not found"));

        if (!isAdmin && !callerId.equals(t.getDoctorId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to this treatment");
        }

        t.setNotes(req.notes().trim());
        Treatment saved = treatmentRepo.save(t);
        realtimeEventService.publishEmergencyUpdate(saved.getEmergencyAppId(), saved.getStatus(), "Treatment updated");

        EmergencyApplication app = emergencyRepo.findById(saved.getEmergencyAppId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Emergency application not found"));
        return toDto(saved, app);
    }

    private List<CaseItemDto> mapTreatmentsBatch(List<Treatment> treatments) {
        if (treatments.isEmpty()) {
            return List.of();
        }
        List<Integer> appIds = treatments.stream().map(Treatment::getEmergencyAppId).distinct().toList();
        Map<Integer, EmergencyApplication> appMap = emergencyRepo.findAllById(appIds).stream()
                .collect(Collectors.toMap(EmergencyApplication::getId, Function.identity()));

        return treatments.stream()
                .filter(t -> appMap.containsKey(t.getEmergencyAppId()))
                .map(t -> toDto(t, appMap.get(t.getEmergencyAppId())))
                .toList();
    }

    private CaseItemDto toDto(Treatment t, EmergencyApplication app) {
        return new CaseItemDto(
                app.getId(),
                t.getId(),
                app.getApplicantName(),
                app.getPhone(),
                app.getAnimalCategory(),
                app.getDescription(),
                app.getLocation(),
                app.getArea(),
                app.getMediaKey(),
                t.getStatus(),
                t.getMedicineAssigned(),
                t.getNotes(),
                t.getLastUpdated()
        );
    }
}
