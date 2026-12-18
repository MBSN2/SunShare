package com.sunshare.insight;

import com.sunshare.installation.InstallationDtos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class InsightDtos {

    public record MonthlyTrendPoint(
            String month,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh,
            BigDecimal selfConsumptionKwh,
            BigDecimal netSurplusKwh,
            long readingCount
    ) {}

    public record AreaInsight(
            String area,
            long installationCount,
            BigDecimal totalCapacityKw,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh,
            BigDecimal selfConsumptionKwh
    ) {}

    public record CommunityInsightsResponse(
            LocalDate fromDate,
            LocalDate toDate,
            BigDecimal totalGenerationKwh,
            BigDecimal totalConsumptionKwh,
            BigDecimal totalSelfConsumptionKwh,
            BigDecimal selfConsumptionRatePct,
            BigDecimal netSurplusKwh,
            long approvedReadingsCount,
            long activeInstallationsCount,
            long totalRegisteredInstallations,
            BigDecimal totalRegisteredCapacityKw,
            long activeProsumersCount,
            List<MonthlyTrendPoint> monthlyTrends,
            List<AreaInsight> areaBreakdown
    ) {}

    public record InstallationInsightsResponse(
            InstallationDtos.InstallationResponse installation,
            LocalDate fromDate,
            LocalDate toDate,
            BigDecimal totalGenerationKwh,
            BigDecimal totalConsumptionKwh,
            BigDecimal totalSelfConsumptionKwh,
            BigDecimal selfConsumptionRatePct,
            BigDecimal netSurplusKwh,
            long approvedReadingsCount,
            long flaggedReadingsCount,
            BigDecimal completenessPct,
            List<String> missingPeriods,
            List<MonthlyTrendPoint> monthlyTrends
    ) {}
}
