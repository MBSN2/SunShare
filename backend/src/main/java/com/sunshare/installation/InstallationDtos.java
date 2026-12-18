package com.sunshare.installation;

import com.sunshare.reading.VerificationStatus;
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
            String area,

            @Size(max = 100, message = "Service connection number must not exceed 100 characters")
            String serviceConnectionNumber,

            @Size(max = 100, message = "Meter number must not exceed 100 characters")
            String meterNumber
    ) {}

    public record UpdateInstallationRequest(
            @NotNull(message = "Installation type is required")
            InstallationType type,

            @DecimalMin(value = "0.01", message = "Capacity must be greater than 0 kW")
            BigDecimal capacityKw,

            LocalDate commissionedOn,

            @NotBlank(message = "Area is required")
            @Size(max = 100, message = "Area must not exceed 100 characters")
            String area,

            @Size(max = 100, message = "Service connection number must not exceed 100 characters")
            String serviceConnectionNumber,

            @Size(max = 100, message = "Meter number must not exceed 100 characters")
            String meterNumber
    ) {}

    public record BillResponse(
            Long id,
            Long installationId,
            Long uploadedById,
            String uploadedByName,
            String originalFilename,
            String contentType,
            Long fileSizeBytes,
            boolean active,
            String fileReference,
            VerificationStatus ocrStatus,
            String extractedConsumerName,
            String extractedConsumerNumber,
            String extractedMeterNumber,
            String extractedBillingPeriod,
            BigDecimal extractedPrevReading,
            BigDecimal extractedCurrReading,
            BigDecimal extractedUnitsConsumed,
            BigDecimal extractedImportUnits,
            BigDecimal extractedExportUnits,
            String ocrRawNotes,
            Instant uploadedAt,
            Instant supersededAt
    ) {
        public static BillResponse from(InstallationBill b) {
            return new BillResponse(
                    b.getId(),
                    b.getInstallation().getId(),
                    b.getUploadedBy().getId(),
                    b.getUploadedBy().getName(),
                    b.getOriginalFilename(),
                    b.getContentType(),
                    b.getFileSizeBytes(),
                    b.isActive(),
                    "/api/installations/" + b.getInstallation().getId() + "/bills/" + b.getId() + "/file",
                    b.getOcrStatus(),
                    b.getExtractedConsumerName(),
                    b.getExtractedConsumerNumber(),
                    b.getExtractedMeterNumber(),
                    b.getExtractedBillingPeriod(),
                    b.getExtractedPrevReading(),
                    b.getExtractedCurrReading(),
                    b.getExtractedUnitsConsumed(),
                    b.getExtractedImportUnits(),
                    b.getExtractedExportUnits(),
                    b.getOcrRawNotes(),
                    b.getUploadedAt(),
                    b.getSupersededAt()
            );
        }
    }

    public record InstallationResponse(
            Long id,
            Long ownerId,
            String ownerName,
            String ownerEmail,
            InstallationType type,
            BigDecimal capacityKw,
            LocalDate commissionedOn,
            String area,
            String serviceConnectionNumber,
            String meterNumber,
            boolean hasActiveBill,
            String activeBillReference,
            BillResponse activeBill,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static InstallationResponse from(Installation i) {
            return from(i, null, false);
        }

        public static InstallationResponse from(Installation i, InstallationBill bill, boolean includeBillDetails) {
            boolean hasBill = bill != null;
            String billRef = hasBill ? "/api/installations/" + i.getId() + "/bill/file" : null;
            return new InstallationResponse(
                    i.getId(),
                    i.getOwner().getId(),
                    i.getOwner().getName(),
                    i.getOwner().getEmail(),
                    i.getType(),
                    i.getCapacityKw(),
                    i.getCommissionedOn(),
                    i.getArea(),
                    i.getServiceConnectionNumber(),
                    i.getMeterNumber(),
                    hasBill,
                    billRef,
                    (hasBill && includeBillDetails) ? BillResponse.from(bill) : null,
                    i.getCreatedAt(),
                    i.getUpdatedAt()
            );
        }
    }
}
