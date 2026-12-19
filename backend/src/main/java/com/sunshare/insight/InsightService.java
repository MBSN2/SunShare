package com.sunshare.insight;

import com.sunshare.common.BadRequestException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationDtos;
import com.sunshare.installation.InstallationRepository;
import com.sunshare.reading.EnergyReading;
import com.sunshare.reading.ReadingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
@RequiredArgsConstructor
public class InsightService {

    private final ReadingRepository readingRepository;
    private final InstallationRepository installationRepository;

    @Transactional(readOnly = true)
    public InsightDtos.CommunityInsightsResponse getCommunityInsights(LocalDate from, LocalDate to) {
        validateDateRange(from, to);

        List<EnergyReading> approvedReadings = readingRepository.findApprovedInRange(from, to);
        List<Installation> allInstallations = installationRepository.findAllWithOwner();

        BigDecimal totalGen = BigDecimal.ZERO;
        BigDecimal totalCons = BigDecimal.ZERO;
        BigDecimal totalSelf = BigDecimal.ZERO;
        Set<Long> activeInstallations = new HashSet<>();
        Set<Long> activeProsumers = new HashSet<>();

        Map<YearMonth, TrendAccumulator> monthlyMap = new TreeMap<>();
        Map<String, AreaAccumulator> areaMap = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);

        for (Installation inst : allInstallations) {
            AreaAccumulator acc = areaMap.computeIfAbsent(inst.getArea(), k -> new AreaAccumulator(inst.getArea()));
            acc.installationCount++;
            if (inst.getCapacityKw() != null) {
                acc.totalCapacityKw = acc.totalCapacityKw.add(inst.getCapacityKw());
            }
        }

        for (EnergyReading r : approvedReadings) {
            BigDecimal gen = r.getGenerationKwh();
            BigDecimal cons = r.getConsumptionKwh();
            BigDecimal self = gen.min(cons);

            totalGen = totalGen.add(gen);
            totalCons = totalCons.add(cons);
            totalSelf = totalSelf.add(self);

            activeInstallations.add(r.getInstallation().getId());
            activeProsumers.add(r.getInstallation().getOwner().getId());

            YearMonth ym = YearMonth.from(r.getPeriodStart());
            monthlyMap.computeIfAbsent(ym, k -> new TrendAccumulator(ym.toString()))
                    .add(gen, cons, self);

            String area = r.getInstallation().getArea();
            areaMap.computeIfAbsent(area, k -> new AreaAccumulator(area))
                    .addEnergy(gen, cons, self);
        }

        BigDecimal totalCapacity = allInstallations.stream()
                .map(Installation::getCapacityKw)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal selfRatePct = calculateSelfConsumptionRate(totalGen, totalSelf);
        BigDecimal netSurplus = totalGen.subtract(totalCons).setScale(3, RoundingMode.HALF_UP);

        List<InsightDtos.MonthlyTrendPoint> trends = monthlyMap.values().stream()
                .map(TrendAccumulator::toDto)
                .toList();

        List<InsightDtos.AreaInsight> areas = areaMap.values().stream()
                .map(AreaAccumulator::toDto)
                .toList();

        return new InsightDtos.CommunityInsightsResponse(
                from,
                to,
                totalGen.setScale(3, RoundingMode.HALF_UP),
                totalCons.setScale(3, RoundingMode.HALF_UP),
                totalSelf.setScale(3, RoundingMode.HALF_UP),
                selfRatePct,
                netSurplus,
                approvedReadings.size(),
                activeInstallations.size(),
                allInstallations.size(),
                totalCapacity.setScale(2, RoundingMode.HALF_UP),
                activeProsumers.size(),
                trends,
                areas
        );
    }

    @Transactional(readOnly = true)
    public InsightDtos.InstallationInsightsResponse getInstallationInsights(
            Long installationId,
            LocalDate from,
            LocalDate to) {
        validateDateRange(from, to);

        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));

        List<EnergyReading> approvedReadings = readingRepository
                .findApprovedByInstallationInRange(installationId, from, to);

        BigDecimal totalGen = BigDecimal.ZERO;
        BigDecimal totalCons = BigDecimal.ZERO;
        BigDecimal totalSelf = BigDecimal.ZERO;
        long flaggedCount = 0;

        Map<YearMonth, TrendAccumulator> monthlyMap = new TreeMap<>();
        Set<YearMonth> coveredMonths = new TreeSet<>();

        for (EnergyReading r : approvedReadings) {
            BigDecimal gen = r.getGenerationKwh();
            BigDecimal cons = r.getConsumptionKwh();
            BigDecimal self = gen.min(cons);

            totalGen = totalGen.add(gen);
            totalCons = totalCons.add(cons);
            totalSelf = totalSelf.add(self);
            if (r.getQualityFlag() != null) {
                flaggedCount++;
            }

            YearMonth ym = YearMonth.from(r.getPeriodStart());
            coveredMonths.add(ym);
            monthlyMap.computeIfAbsent(ym, k -> new TrendAccumulator(ym.toString()))
                    .add(gen, cons, self);
        }

        List<String> missingPeriods = computeMissingMonths(coveredMonths, from, to);
        int expectedMonths = coveredMonths.size() + missingPeriods.size();
        BigDecimal completenessPct = expectedMonths == 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.valueOf(coveredMonths.size() * 100.0 / expectedMonths)
                        .setScale(2, RoundingMode.HALF_UP);

        BigDecimal selfRatePct = calculateSelfConsumptionRate(totalGen, totalSelf);
        BigDecimal netSurplus = totalGen.subtract(totalCons).setScale(3, RoundingMode.HALF_UP);

        List<InsightDtos.MonthlyTrendPoint> trends = monthlyMap.values().stream()
                .map(TrendAccumulator::toDto)
                .toList();

        return new InsightDtos.InstallationInsightsResponse(
                InstallationDtos.InstallationResponse.from(installation),
                from,
                to,
                totalGen.setScale(3, RoundingMode.HALF_UP),
                totalCons.setScale(3, RoundingMode.HALF_UP),
                totalSelf.setScale(3, RoundingMode.HALF_UP),
                selfRatePct,
                netSurplus,
                approvedReadings.size(),
                flaggedCount,
                completenessPct,
                missingPeriods,
                trends
        );
    }

    private void validateDateRange(LocalDate from, LocalDate to) {
        LocalDate today = LocalDate.now();
        if (from != null && from.isAfter(today)) {
            throw new BadRequestException("'from' date cannot be in the future");
        }
        if (to != null && to.isAfter(today)) {
            throw new BadRequestException("'to' date cannot be in the future");
        }
        if (from != null && to != null && to.isBefore(from)) {
            throw new BadRequestException("'to' date must be on or after 'from' date");
        }
    }

    private BigDecimal calculateSelfConsumptionRate(BigDecimal totalGen, BigDecimal totalSelf) {
        if (totalGen.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return totalSelf.multiply(BigDecimal.valueOf(100))
                .divide(totalGen, 2, RoundingMode.HALF_UP);
    }

    private List<String> computeMissingMonths(Set<YearMonth> covered, LocalDate from, LocalDate to) {
        if (covered.isEmpty() && (from == null || to == null)) {
            return List.of();
        }
        YearMonth start = from != null ? YearMonth.from(from) : covered.iterator().next();
        YearMonth end = to != null ? YearMonth.from(to)
                : covered.stream().reduce((first, second) -> second).orElse(start);
        if (end.isBefore(start)) {
            return List.of();
        }
        List<String> missing = new ArrayList<>();
        YearMonth cursor = start;
        while (!cursor.isAfter(end)) {
            if (!covered.contains(cursor)) {
                missing.add(cursor.toString());
            }
            cursor = cursor.plusMonths(1);
        }
        return missing;
    }

    private static class TrendAccumulator {
        final String month;
        BigDecimal generation = BigDecimal.ZERO;
        BigDecimal consumption = BigDecimal.ZERO;
        BigDecimal selfConsumption = BigDecimal.ZERO;
        long count = 0;

        TrendAccumulator(String month) {
            this.month = month;
        }

        void add(BigDecimal gen, BigDecimal cons, BigDecimal self) {
            generation = generation.add(gen);
            consumption = consumption.add(cons);
            selfConsumption = selfConsumption.add(self);
            count++;
        }

        InsightDtos.MonthlyTrendPoint toDto() {
            return new InsightDtos.MonthlyTrendPoint(
                    month,
                    generation.setScale(3, RoundingMode.HALF_UP),
                    consumption.setScale(3, RoundingMode.HALF_UP),
                    selfConsumption.setScale(3, RoundingMode.HALF_UP),
                    generation.subtract(consumption).setScale(3, RoundingMode.HALF_UP),
                    count
            );
        }
    }

    private static class AreaAccumulator {
        final String area;
        long installationCount = 0;
        BigDecimal totalCapacityKw = BigDecimal.ZERO;
        BigDecimal generation = BigDecimal.ZERO;
        BigDecimal consumption = BigDecimal.ZERO;
        BigDecimal selfConsumption = BigDecimal.ZERO;

        AreaAccumulator(String area) {
            this.area = area;
        }

        void addEnergy(BigDecimal gen, BigDecimal cons, BigDecimal self) {
            generation = generation.add(gen);
            consumption = consumption.add(cons);
            selfConsumption = selfConsumption.add(self);
        }

        InsightDtos.AreaInsight toDto() {
            return new InsightDtos.AreaInsight(
                    area,
                    installationCount,
                    totalCapacityKw.setScale(2, RoundingMode.HALF_UP),
                    generation.setScale(3, RoundingMode.HALF_UP),
                    consumption.setScale(3, RoundingMode.HALF_UP),
                    selfConsumption.setScale(3, RoundingMode.HALF_UP)
            );
        }
    }
}
