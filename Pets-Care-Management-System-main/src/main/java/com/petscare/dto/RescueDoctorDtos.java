package com.petscare.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class RescueDoctorDtos {

    private RescueDoctorDtos() {}

    public record CaseItemDto(
            Integer emergencyAppId,
            Integer treatmentId,
            String applicantName,
            String phone,
            String animalCategory,
            String description,
            String location,
            String area,
            String mediaKey,
            String status,
            String medicineAssigned,
            String notes,
            LocalDateTime lastUpdated
    ) {}

    public record PrescribeRequest(
            @NotBlank(message = "Medicine is required")
            @Size(max = 255)
            String medicineAssigned,

            @Size(max = 500)
            String notes,

            @Size(max = 80)
            String status
    ) {}

    public record NotesRequest(
            @NotBlank(message = "Notes cannot be empty")
            @Size(max = 500)
            String notes
    ) {}
}
