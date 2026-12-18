package com.sunshare.reading;

import com.sunshare.installation.InstallationDtos;
import com.sunshare.installation.InstallationType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class ReadingDtos {

    public record MeterOcrDetails(
            VerificationStatus status,
            String meterNumber,
            BigDecimal displayedReading,
            String unit,
            String notes
    ) {}

    public record SubmitReadingRequest(
            @NotNull(message = "Period start date is required")
            LocalDate periodStart,

            @NotNull(message = "Period end date is required")
            LocalDate periodEnd,

            @NotNull(message = "Generation kWh is required")
            @DecimalMin(value = "0.000", message = "Generation kWh must be >= 0")
            BigDecimal generationKwh,

            @NotNull(message = "Consumption kWh is required")
            @DecimalMin(value = "0.000", message = "Consumption kWh must be >= 0")
            BigDecimal consumptionKwh,

            Long supersedesReadingId,

            @Size(max = 500, message = "Correction reason must not exceed 500 characters")
            String correctionReason
    ) {}

    public record ReviewReadingRequest(
            @NotNull(message = "Review decision is required")
            ReviewDecision decision,

            @Size(max = 500, message = "Review comment must not exceed 500 characters")
            String comment,

            Long version
    ) {}

    public record ReadingResponse(
            Long id,
            Long installationId,
            InstallationType installationType,
            String installationArea,
            BigDecimal installationCapacityKw,
            String serviceConnectionNumber,
            String registeredMeterNumber,
            Long ownerId,
            String ownerName,
            String ownerEmail,
            LocalDate periodStart,
            LocalDate periodEnd,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh,
            ReadingStatus status,
            ReadingSource source,
            boolean hasImage,
            String imageReference,
            String electricityBillReference,
            Instant submittedAt,
            Long supersedesReadingId,
            String correctionReason,
            String qualityFlag,
            String qualityNote,
            boolean anomalyDetected,
            List<String> anomalyReasons,
            MeterOcrDetails meterOcr,
            InstallationDtos.BillResponse billOcr,
            VerificationStatus verificationStatus,
            List<String> verificationWarnings,
            Long version,
            Instant createdAt,
            Instant updatedAt,
            Long reviewedById,
            String reviewedByName,
            ReviewDecision reviewDecision,
            String reviewComment,
            Instant reviewedAt
    ) {
        public static ReadingResponse from(EnergyReading r, ReadingReview review) {
            boolean hasImg = r.getImagePath() != null && !r.getImagePath().isBlank();
            String imageRef = hasImg ? "/api/readings/" + r.getId() + "/image" : null;
            String billRef = r.getBill() != null
                    ? "/api/installations/" + r.getInstallation().getId() + "/bills/" + r.getBill().getId() + "/file"
                    : null;
            Instant submitted = r.getSubmittedAt() != null ? r.getSubmittedAt() : r.getCreatedAt();
            List<String> reasons = AnomalyDetectionService.deserializeReasons(r.getAnomalyReasons());
            List<String> warnings = AnomalyDetectionService.deserializeReasons(r.getVerificationWarnings());
            MeterOcrDetails meterOcr = new MeterOcrDetails(
                    r.getMeterOcrStatus(),
                    r.getExtractedMeterNumber(),
                    r.getExtractedMeterReading(),
                    r.getExtractedMeterUnit(),
                    r.getMeterOcrNotes()
            );
            InstallationDtos.BillResponse billOcr = r.getBill() != null
                    ? InstallationDtos.BillResponse.from(r.getBill())
                    : null;
            return new ReadingResponse(
                    r.getId(),
                    r.getInstallation().getId(),
                    r.getInstallation().getType(),
                    r.getInstallation().getArea(),
                    r.getInstallation().getCapacityKw(),
                    r.getInstallation().getServiceConnectionNumber(),
                    r.getInstallation().getMeterNumber(),
                    r.getInstallation().getOwner().getId(),
                    r.getInstallation().getOwner().getName(),
                    r.getInstallation().getOwner().getEmail(),
                    r.getPeriodStart(),
                    r.getPeriodEnd(),
                    r.getGenerationKwh(),
                    r.getConsumptionKwh(),
                    r.getStatus(),
                    r.getSource(),
                    hasImg,
                    imageRef,
                    billRef,
                    submitted,
                    r.getSupersedesReading() != null ? r.getSupersedesReading().getId() : null,
                    r.getCorrectionReason(),
                    r.getQualityFlag(),
                    r.getQualityNote(),
                    r.isAnomalyDetected(),
                    reasons,
                    meterOcr,
                    billOcr,
                    r.getVerificationStatus(),
                    warnings,
                    r.getVersion(),
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    review != null ? review.getReviewer().getId() : null,
                    review != null ? review.getReviewer().getName() : null,
                    review != null ? review.getDecision() : null,
                    review != null ? review.getComment() : null,
                    review != null ? review.getReviewedAt() : null
            );
        }
    }

    public record ReadingPageResponse(
            List<ReadingResponse> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}

    public record CsvRowError(
            int rowNumber,
            String periodStart,
            String message
    ) {}

    public record CsvImportResponse(
            int totalRows,
            int importedCount,
            int failedCount,
            List<ReadingResponse> importedReadings,
            List<CsvRowError> errors
    ) {}
}
