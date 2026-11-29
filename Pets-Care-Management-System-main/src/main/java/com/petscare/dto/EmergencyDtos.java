package com.petscare.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public final class EmergencyDtos {

    private EmergencyDtos() {}

    public record SubmitEmergencyRequest(
            @NotBlank(message = "Applicant name is required")
            @Size(max = 150)
            String applicantName,

            @NotBlank(message = "Phone is required")
            @Size(max = 30)
            String phone,

            @NotBlank(message = "Animal category is required")
            @Size(max = 80)
            String animalCategory,

            @NotBlank(message = "Description is required")
            @Size(max = 500)
            String description,

            @NotBlank(message = "Location is required")
            @Size(max = 255)
            String location,

            @NotBlank(message = "Area is required")
            @Size(max = 120)
            String area,

            @Size(max = 255)
            String mediaKey
    ) {}

    public record EmergencySummary(
            Integer id,
            String applicantName,
            String phone,
            String animalCategory,
            String description,
            String location,
            String area,
            String mediaKey,
            Integer assignedRescueId,
            LocalDateTime applicationDate
    ) {}

    public record EmergencyTrackResponse(
            Integer id,
            String animalCategory,
            String description,
            String location,
            String area,
            String mediaKey,
            String status,
            String assignedRescueName,
            String assignedRescuePhone,
            String assignedDoctorName,
            String assignedDoctorSpecialty,
            String medicineAssigned,
            String notes,
            LocalDateTime applicationDate,
            LocalDateTime lastUpdated
    ) {}

    public record CursorPage<T>(
            List<T> items,
            Integer nextCursor,
            boolean hasMore
    ) {}
}
