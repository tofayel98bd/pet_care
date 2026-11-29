package com.petscare.controller;

import com.petscare.dto.EmergencyDtos.*;
import com.petscare.service.EmergencyV1Service;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/emergency")
public class EmergencyV1Controller {

    private final EmergencyV1Service emergencyService;

    public EmergencyV1Controller(EmergencyV1Service emergencyService) {
        this.emergencyService = emergencyService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<EmergencyTrackResponse> submit(
            @Valid @RequestBody SubmitEmergencyRequest request,
            Authentication auth) {
        Integer userId = (Integer) auth.getDetails();
        return ResponseEntity.status(HttpStatus.CREATED).body(emergencyService.submit(request, userId));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ResponseEntity<CursorPage<EmergencySummary>> myApplications(
            @RequestParam(required = false) Integer cursor,
            @RequestParam(defaultValue = "20") int limit,
            Authentication auth) {
        Integer userId = (Integer) auth.getDetails();
        return ResponseEntity.ok(emergencyService.listByCustomer(userId, cursor, limit));
    }

    @GetMapping("/{id}/track")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<EmergencyTrackResponse> track(
            @PathVariable Integer id,
            Authentication auth) {
        Integer userId = (Integer) auth.getDetails();
        String role = auth.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(a -> a.replace("ROLE_", ""))
                .findFirst()
                .orElse("CUSTOMER");
        return ResponseEntity.ok(emergencyService.trackWithOwnershipCheck(id, userId, role));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CursorPage<EmergencySummary>> listAll(
            @RequestParam(required = false) Integer cursor,
            @RequestParam(defaultValue = "20") int limit) {
        return ResponseEntity.ok(emergencyService.listAll(cursor, limit));
    }
}
