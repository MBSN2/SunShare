package com.sunshare.installation;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class InstallationDtos {

    public record CreateInstallationRequest(
            @NotNull(message = "Installation type is required")
            InstallationType type,

            @DecimalMin(value = "0.01", message = "Capacity must be greater than 0 kW")
            BigDecimal capacityKw,

            LocalDate commissionedOn,

            @NotBlank(message = "Area is required")
            @Size(max = 100, message = "Area must not exceed 100 characters")
            String area
    ) {}

    public record UpdateInstallationRequest(
            @NotNull(message = "Installation type is required")
            InstallationType type,

            @DecimalMin(value = "0.01", message = "Capacity must be greater than 0 kW")
            BigDecimal capacityKw,

            LocalDate commissionedOn,

            @NotBlank(message = "Area is required")
            @Size(max = 100, message = "Area must not exceed 100 characters")
            String area
    ) {}

    public record InstallationResponse(
            Long id,
            Long ownerId,
            String ownerName,
            String ownerEmail,
            InstallationType type,
            BigDecimal capacityKw,
            LocalDate commissionedOn,
            String area,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static InstallationResponse from(Installation i) {
            return new InstallationResponse(
                    i.getId(),
                    i.getOwner().getId(),
                    i.getOwner().getName(),
                    i.getOwner().getEmail(),
                    i.getType(),
                    i.getCapacityKw(),
                    i.getCommissionedOn(),
                    i.getArea(),
                    i.getCreatedAt(),
                    i.getUpdatedAt()
            );
        }
    }
}
