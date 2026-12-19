package com.sunshare.report;

import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationRepository;
import com.sunshare.reading.EnergyReading;
import com.sunshare.reading.ReadingRepository;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReadingRepository readingRepository;
    private final InstallationRepository installationRepository;
    private final EmissionFactorRepository emissionFactorRepository;

    @Transactional(readOnly = true)
    public List<ReportDtos.EmissionFactorResponse> listEmissionFactors() {
        return emissionFactorRepository.findAllByOrderByRegionAscEffectiveFromDesc().stream()
                .map(ReportDtos.EmissionFactorResponse::from)
                .toList();
    }

    @Transactional
    public ReportDtos.EmissionFactorResponse createEmissionFactor(ReportDtos.CreateEmissionFactorRequest request) {
        String region = request.region().trim();
        if (emissionFactorRepository.existsByRegionIgnoreCaseAndEffectiveFrom(region, request.effectiveFrom())) {
            throw new ConflictException(
                    "An emission factor already exists for region '" + region
                            + "' effective " + request.effectiveFrom());
        }
        EmissionFactor saved = emissionFactorRepository.save(EmissionFactor.builder()
                .region(region)
                .factorKgPerKwh(request.factorKgPerKwh().setScale(5, RoundingMode.HALF_UP))
                .source(request.source().trim())
                .effectiveFrom(request.effectiveFrom())
                .build());
        return ReportDtos.EmissionFactorResponse.from(saved);
    }

    @Transactional
    public void deleteEmissionFactor(Long id) {
        if (!emissionFactorRepository.existsById(id)) {
            throw new ResourceNotFoundException("Emission factor not found: " + id);
        }
        emissionFactorRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public ReportDtos.EnergyReportResponse generateEnergyReport(String period, LocalDate from, LocalDate to) {
        String normalizedPeriod = normalizePeriod(period);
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

        List<Installation> allInstallations = installationRepository.findAllWithOwner();
        long totalInstallations = allInstallations.size();
        List<EnergyReading> approvedReadings = readingRepository.findApprovedInRange(from, to);

        Map<String, PeriodBucket> buckets = new TreeMap<>();
        Map<Long, EmissionFactor> appliedFactorMap = new LinkedHashMap<>();

        for (EnergyReading r : approvedReadings) {
            String label = normalizedPeriod.equals("yearly")
                    ? String.valueOf(r.getPeriodStart().getYear())
                    : YearMonth.from(r.getPeriodStart()).toString();

            PeriodBucket bucket = buckets.computeIfAbsent(label, PeriodBucket::new);
            BigDecimal gen = r.getGenerationKwh();
            BigDecimal cons = r.getConsumptionKwh();
            BigDecimal self = gen.min(cons);

            bucket.generation = bucket.generation.add(gen);
            bucket.consumption = bucket.consumption.add(cons);
            bucket.selfConsumption = bucket.selfConsumption.add(self);
            bucket.installationIds.add(r.getInstallation().getId());
            bucket.prosumerIds.add(r.getInstallation().getOwner().getId());

            Optional<EmissionFactor> factorOpt = resolveEmissionFactor(
                    r.getInstallation().getArea(), r.getPeriodStart());
            if (factorOpt.isPresent()) {
                EmissionFactor factor = factorOpt.get();
                appliedFactorMap.putIfAbsent(factor.getId(), factor);
                bucket.avoidedEmissions = bucket.avoidedEmissions.add(
                        gen.multiply(factor.getFactorKgPerKwh()));
                bucket.coveredGeneration = bucket.coveredGeneration.add(gen);
                bucket.hasEmissions = true;
            } else {
                bucket.hasUncoveredGeneration = bucket.hasUncoveredGeneration
                        || gen.compareTo(BigDecimal.ZERO) > 0;
            }
        }

        BigDecimal totalGen = BigDecimal.ZERO;
        BigDecimal totalCons = BigDecimal.ZERO;
        BigDecimal totalSelf = BigDecimal.ZERO;
        BigDecimal totalAvoided = BigDecimal.ZERO;
        boolean anyEmissionsConfigured = !appliedFactorMap.isEmpty();

        List<ReportDtos.EnergyReportRow> rows = new ArrayList<>();
        BigDecimal completenessSum = BigDecimal.ZERO;

        for (PeriodBucket b : buckets.values()) {
            BigDecimal completeness = totalInstallations == 0
                    ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.valueOf(b.installationIds.size() * 100.0 / totalInstallations)
                            .setScale(2, RoundingMode.HALF_UP);
            completenessSum = completenessSum.add(completeness);

            BigDecimal rowAvoided = b.hasEmissions
                    ? b.avoidedEmissions.setScale(3, RoundingMode.HALF_UP)
                    : null;
            String emissionNote;
            if (!b.hasEmissions) {
                emissionNote = "Omitted — no documented emission factor configured for region/period";
            } else if (b.hasUncoveredGeneration) {
                emissionNote = "Partial — calculated only for regions with configured emission factors";
            } else {
                emissionNote = "Calculated using configured regional emission factor(s)";
            }

            if (rowAvoided != null) {
                totalAvoided = totalAvoided.add(rowAvoided);
            }
            totalGen = totalGen.add(b.generation);
            totalCons = totalCons.add(b.consumption);
            totalSelf = totalSelf.add(b.selfConsumption);

            rows.add(new ReportDtos.EnergyReportRow(
                    b.label,
                    b.generation.setScale(3, RoundingMode.HALF_UP),
                    b.consumption.setScale(3, RoundingMode.HALF_UP),
                    b.selfConsumption.setScale(3, RoundingMode.HALF_UP),
                    b.installationIds.size(),
                    totalInstallations,
                    completeness,
                    b.prosumerIds.size(),
                    rowAvoided,
                    emissionNote
            ));
        }

        BigDecimal overallCompleteness = rows.isEmpty()
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : completenessSum.divide(BigDecimal.valueOf(rows.size()), 2, RoundingMode.HALF_UP);

        List<ReportDtos.EmissionFactorResponse> appliedFactors = appliedFactorMap.values().stream()
                .map(ReportDtos.EmissionFactorResponse::from)
                .toList();

        return new ReportDtos.EnergyReportResponse(
                normalizedPeriod,
                from,
                to,
                totalGen.setScale(3, RoundingMode.HALF_UP),
                totalCons.setScale(3, RoundingMode.HALF_UP),
                totalSelf.setScale(3, RoundingMode.HALF_UP),
                totalInstallations,
                overallCompleteness,
                anyEmissionsConfigured,
                anyEmissionsConfigured ? totalAvoided.setScale(3, RoundingMode.HALF_UP) : null,
                appliedFactors,
                rows
        );
    }

    @Transactional(readOnly = true)
    public String exportEnergyReportCsv(String period, LocalDate from, LocalDate to) {
        ReportDtos.EnergyReportResponse report = generateEnergyReport(period, from, to);
        StringWriter out = new StringWriter();

        List<String> headers = new ArrayList<>(List.of(
                "period",
                "generation_kwh",
                "consumption_kwh",
                "self_consumption_kwh",
                "participating_installations",
                "total_installations",
                "completeness_pct",
                "active_prosumers"
        ));
        if (report.emissionsConfigured()) {
            headers.add("avoided_emissions_kg");
            headers.add("emission_note");
        }

        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader(headers.toArray(String[]::new))
                .build();

        try (CSVPrinter printer = new CSVPrinter(out, format)) {
            for (ReportDtos.EnergyReportRow row : report.periods()) {
                List<Object> cols = new ArrayList<>(List.of(
                        row.periodLabel(),
                        row.generationKwh(),
                        row.consumptionKwh(),
                        row.selfConsumptionKwh(),
                        row.participatingInstallations(),
                        row.totalInstallations(),
                        row.completenessPct(),
                        row.activeProsumers()
                ));
                if (report.emissionsConfigured()) {
                    cols.add(row.avoidedEmissionsKg() != null ? row.avoidedEmissionsKg() : "");
                    cols.add(row.emissionNote());
                }
                printer.printRecord(cols);
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to generate CSV report", ex);
        }
        return out.toString();
    }

    private Optional<EmissionFactor> resolveEmissionFactor(String area, LocalDate periodStart) {
        if (area != null && !area.isBlank()) {
            Optional<EmissionFactor> regional = emissionFactorRepository
                    .findFirstByRegionIgnoreCaseAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                            area.trim(), periodStart);
            if (regional.isPresent()) {
                return regional;
            }
        }
        return emissionFactorRepository
                .findFirstByRegionIgnoreCaseAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
                        "ALL", periodStart);
    }

    private String normalizePeriod(String period) {
        if (period == null || period.isBlank()) {
            return "monthly";
        }
        String lower = period.trim().toLowerCase();
        if (!lower.equals("monthly") && !lower.equals("yearly")) {
            throw new BadRequestException("Unsupported report period: " + period + " (use 'monthly' or 'yearly')");
        }
        return lower;
    }

    private static class PeriodBucket {
        final String label;
        BigDecimal generation = BigDecimal.ZERO;
        BigDecimal consumption = BigDecimal.ZERO;
        BigDecimal selfConsumption = BigDecimal.ZERO;
        BigDecimal avoidedEmissions = BigDecimal.ZERO;
        BigDecimal coveredGeneration = BigDecimal.ZERO;
        boolean hasEmissions = false;
        boolean hasUncoveredGeneration = false;
        final Set<Long> installationIds = new HashSet<>();
        final Set<Long> prosumerIds = new HashSet<>();

        PeriodBucket(String label) {
            this.label = label;
        }
    }
}
