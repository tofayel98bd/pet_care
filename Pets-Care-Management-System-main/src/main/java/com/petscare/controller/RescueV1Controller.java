package com.petscare.controller;

import com.petscare.dto.RescueDoctorDtos.CaseItemDto;
import com.petscare.service.RescueDoctorV1Service;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rescue")
@PreAuthorize("hasAnyRole('RESCUE', 'ADMIN')")
public class RescueV1Controller {

    private final RescueDoctorV1Service service;

    public RescueV1Controller(RescueDoctorV1Service service) {
        this.service = service;
    }

    @GetMapping("/missions")
    public ResponseEntity<List<CaseItemDto>> myMissions(Authentication auth) {
        Integer rescueId = (Integer) auth.getDetails();
        return ResponseEntity.ok(service.getRescueMissions(rescueId));
    }

    @PostMapping("/missions/{emergencyAppId}/complete")
    public ResponseEntity<CaseItemDto> completeMission(
            @PathVariable Integer emergencyAppId,
            Authentication auth) {
        Integer callerId = (Integer) auth.getDetails();
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        return ResponseEntity.ok(service.completeRescue(emergencyAppId, callerId, isAdmin));
    }
}
