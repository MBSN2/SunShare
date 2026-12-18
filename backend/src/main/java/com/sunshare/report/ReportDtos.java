package com.sunshare.report;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class ReportDtos {

    public record CreateEmissionFactorRequest(
            @NotBlank(message = "Region is required")
            @Size(max = 100, message = "Region must not exceed 100 characters")
            String region,

            @NotNull(message = "Emission factor is required")
            @DecimalMin(value = "0.00000", message = "Emission factor must be non-negative")
            BigDecimal factorKgPerKwh,

            @NotBlank(message = "Source citation is required")
            @Size(max = 255, message = "Source must not exceed 255 characters")
            String source,

            @NotNull(message = "Effective date is required")
            LocalDate effectiveFrom
    ) {}

    public record EmissionFactorResponse(
            Long id,
            String region,
            BigDecimal factorKgPerKwh,
            String source,
            LocalDate effectiveFrom,
            Instant createdAt
    ) {
        public static EmissionFactorResponse from(EmissionFactor ef) {
            return new EmissionFactorResponse(
                    ef.getId(),
                    ef.getRegion(),
                    ef.getFactorKgPerKwh(),
                    ef.getSource(),
                    ef.getEffectiveFrom(),
                    ef.getCreatedAt()
            );
        }
    }

    public record EnergyReportRow(
            String periodLabel,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh,
            BigDecimal selfConsumptionKwh,
            long participatingInstallations,
            long totalInstallations,
            BigDecimal completenessPct,
            long activeProsumers,
            BigDecimal avoidedEmissionsKg,
            String emissionNote
    ) {}

    public record EnergyReportResponse(
            String periodType,
            LocalDate fromDate,
            LocalDate toDate,
            BigDecimal totalGenerationKwh,
            BigDecimal totalConsumptionKwh,
            BigDecimal totalSelfConsumptionKwh,
            long totalRegisteredInstallations,
            BigDecimal overallCompletenessPct,
            boolean emissionsConfigured,
            BigDecimal totalAvoidedEmissionsKg,
            List<EmissionFactorResponse> appliedFactors,
            List<EnergyReportRow> periods
    ) {}
}
