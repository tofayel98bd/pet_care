package com.petscare.controller;

import com.petscare.entity.AdoptionPet;
import com.petscare.entity.AdoptionRequest;
import com.petscare.repository.AdoptionPetRepository;
import com.petscare.repository.AdoptionRequestRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class AdoptionV1Controller {

    private final AdoptionPetRepository petRepo;
    private final AdoptionRequestRepository requestRepo;

    public AdoptionV1Controller(AdoptionPetRepository petRepo, AdoptionRequestRepository requestRepo) {
        this.petRepo = petRepo;
        this.requestRepo = requestRepo;
    }

    public record AdoptionPetDto(Integer id, String name, String category, String description,
                                 String status, String mediaKey, LocalDateTime addedDate) {}

    public record CreateAdoptionPetRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 80) String category,
            @Size(max = 500) String description,
            @Size(max = 255) String mediaKey
    ) {}

    public record CreateAdoptionRequest(
            @NotNull Integer petId,
            @NotBlank @Size(max = 150) String applicantName,
            @NotBlank @Size(max = 30) String phone,
            @Email @Size(max = 150) String email,
            @NotBlank @Size(max = 500) String reason
    ) {}

    public record DecideRequest(
            @NotBlank @Pattern(regexp = "Approved|Rejected") String status
    ) {}

    @GetMapping("/adoption/pets")
    @Cacheable("adoption_pets")
    public List<AdoptionPetDto> listAvailablePets() {
        return petRepo.findAllByOrderByIdDesc().stream()
                .filter(p -> "Available".equalsIgnoreCase(p.getStatus()))
                .map(p -> new AdoptionPetDto(p.getId(), p.getName(), p.getCategory(),
                        p.getDescription(), p.getStatus(), p.getMediaKey(), p.getAddedDate()))
                .toList();
    }

    @PostMapping("/adoption/requests")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    @Transactional
    public ResponseEntity<AdoptionRequest> submitRequest(@Valid @RequestBody CreateAdoptionRequest req) {
        AdoptionPet pet = petRepo.findById(req.petId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet not found"));
        if (!"Available".equalsIgnoreCase(pet.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pet is no longer available for adoption");
        }
        AdoptionRequest entity = new AdoptionRequest();
        entity.setPetId(req.petId());
        entity.setApplicantName(req.applicantName().trim());
        entity.setPhone(req.phone().trim());
        entity.setEmail(req.email());
        entity.setReason(req.reason().trim());
        entity.setStatus("Pending");
        return ResponseEntity.status(HttpStatus.CREATED).body(requestRepo.save(entity));
    }

    @PostMapping("/admin/adoption/pets")
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "adoption_pets", allEntries = true)
    @Transactional
    public ResponseEntity<AdoptionPetDto> addPet(@Valid @RequestBody CreateAdoptionPetRequest req) {
        AdoptionPet pet = new AdoptionPet();
        pet.setName(req.name().trim());
        pet.setCategory(req.category().trim());
        pet.setDescription(req.description());
        pet.setMediaKey(req.mediaKey());
        pet.setStatus("Available");
        AdoptionPet saved = petRepo.save(pet);
        return ResponseEntity.status(HttpStatus.CREATED).body(new AdoptionPetDto(
                saved.getId(), saved.getName(), saved.getCategory(), saved.getDescription(),
                saved.getStatus(), saved.getMediaKey(), saved.getAddedDate()));
    }

    @GetMapping("/admin/adoption/requests")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AdoptionRequest> listRequests() {
        return requestRepo.findAll();
    }

    @PostMapping("/admin/adoption/requests/{id}/decide")
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "adoption_pets", allEntries = true)
    @Transactional
    public ResponseEntity<Map<String, Object>> decide(
            @PathVariable Integer id,
            @Valid @RequestBody DecideRequest body) {
        AdoptionRequest req = requestRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Request not found"));
        req.setStatus(body.status());
        requestRepo.save(req);

        if ("Approved".equalsIgnoreCase(body.status())) {
            petRepo.findById(req.getPetId()).ifPresent(pet -> {
                pet.setStatus("Adopted");
                petRepo.save(pet);
            });
        }
        return ResponseEntity.ok(Map.of("success", true, "status", body.status()));
    }
}
