package com.petscare.controller;

import com.petscare.dto.RescueDoctorDtos.*;
import com.petscare.service.RescueDoctorV1Service;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/doctor")
@PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
public class DoctorV1Controller {

    private final RescueDoctorV1Service service;

    public DoctorV1Controller(RescueDoctorV1Service service) {
        this.service = service;
    }

    @GetMapping("/cases")
    public ResponseEntity<List<CaseItemDto>> cases(
            @RequestParam(defaultValue = "false") boolean pool,
            Authentication auth) {
        Integer doctorId = (Integer) auth.getDetails();
        return ResponseEntity.ok(service.getDoctorCases(doctorId, pool));
    }

    @PostMapping("/cases/{emergencyAppId}/claim")
    public ResponseEntity<CaseItemDto> claimCase(
            @PathVariable Integer emergencyAppId,
            Authentication auth) {
        Integer doctorId = (Integer) auth.getDetails();
        return ResponseEntity.ok(service.claimCase(emergencyAppId, doctorId));
    }

    @PostMapping("/treatments/{treatmentId}/prescribe")
    public ResponseEntity<CaseItemDto> prescribe(
            @PathVariable Integer treatmentId,
            @Valid @RequestBody PrescribeRequest request,
            Authentication auth) {
        Integer callerId = (Integer) auth.getDetails();
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(service.prescribe(treatmentId, request, callerId, isAdmin));
    }

    @PostMapping("/treatments/{treatmentId}/notes")
    public ResponseEntity<CaseItemDto> saveNotes(
            @PathVariable Integer treatmentId,
            @Valid @RequestBody NotesRequest request,
            Authentication auth) {
        Integer callerId = (Integer) auth.getDetails();
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(service.saveNotes(treatmentId, request, callerId, isAdmin));
    }
}
