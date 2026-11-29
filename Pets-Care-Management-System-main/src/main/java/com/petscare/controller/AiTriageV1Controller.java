package com.petscare.controller;

import com.petscare.service.AiTriageService;
import com.petscare.service.AiTriageService.TriageResult;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class AiTriageV1Controller {

    private final AiTriageService aiTriageService;

    public AiTriageV1Controller(AiTriageService aiTriageService) {
        this.aiTriageService = aiTriageService;
    }

    public record TriageRequest(
            @NotBlank @Size(max = 80) String animalCategory,
            @NotBlank @Size(max = 500) String symptoms
    ) {}

    @PostMapping("/triage")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<TriageResult> triage(@Valid @RequestBody TriageRequest request, Authentication auth) {
        return ResponseEntity.ok(aiTriageService.analyze(request.animalCategory(), request.symptoms(), auth.getName()));
    }
}
