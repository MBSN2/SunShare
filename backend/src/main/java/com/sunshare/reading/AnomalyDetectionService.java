package com.sunshare.reading;

import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationBill;
import com.sunshare.installation.InstallationType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Performs numeric anomaly detection and two-document verification (meter photograph +
 * electricity bill + installation details) for submitted energy readings.
 * Warnings are informational for coordinator review and never auto-reject or auto-approve.
 */
@Service
public class AnomalyDetectionService {

    private static final BigDecimal HOURS_PER_DAY = BigDecimal.valueOf(24);
    private static final int MAX_REASON_STORAGE_LENGTH = 2000;
    private static final int MAX_NOTE_STORAGE_LENGTH = 500;

    private final ReadingRepository readingRepository;
    private final BigDecimal capacityPlausibilityFactor;
    private final int historicalWindowSize;
    private final int minComparableReadings;
    private final BigDecimal highDeviationMultiplier;
    private final BigDecimal lowDeviationRatio;
    private final BigDecimal minBaselineKwh;

    public AnomalyDetectionService(
            ReadingRepository readingRepository,
            @Value("${app.anomaly.capacity-plausibility-factor:0.5}") BigDecimal capacityPlausibilityFactor,
            @Value("${app.anomaly.historical-window-size:6}") int historicalWindowSize,
            @Value("${app.anomaly.min-comparable-readings:3}") int minComparableReadings,
            @Value("${app.anomaly.high-deviation-multiplier:2.5}") BigDecimal highDeviationMultiplier,
            @Value("${app.anomaly.low-deviation-ratio:0.25}") BigDecimal lowDeviationRatio,
            @Value("${app.anomaly.min-baseline-kwh:10.0}") BigDecimal minBaselineKwh) {
        this.readingRepository = readingRepository;
        this.capacityPlausibilityFactor = capacityPlausibilityFactor;
        this.historicalWindowSize = Math.max(1, historicalWindowSize);
        this.minComparableReadings = Math.max(1, minComparableReadings);
        this.highDeviationMultiplier = highDeviationMultiplier;
        this.lowDeviationRatio = lowDeviationRatio;
        this.minBaselineKwh = minBaselineKwh;
    }

    public VerificationAssessment verifySubmission(
            Installation installation,
            InstallationBill activeBill,
            LocalDate periodStart,
            LocalDate periodEnd,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh,
            OcrService.MeterOcrResult meterOcr) {

        AnomalyAssessment numeric = assess(installation, periodStart, periodEnd, generationKwh, consumptionKwh);
        List<String> warnings = new ArrayList<>(numeric.reasons());

        boolean hasMismatch = false;
        boolean hasMatch = false;

        String photoMeter = meterOcr != null ? normalizeId(meterOcr.meterNumber()) : null;
        String billMeter = activeBill != null ? normalizeId(activeBill.getExtractedMeterNumber()) : null;
        String registeredMeter = normalizeId(installation.getMeterNumber());

        // 1. Compare meter number from meter photo with bill and registered installation
        if (photoMeter != null && billMeter != null) {
            if (!photoMeter.equals(billMeter)) {
                hasMismatch = true;
                warnings.add(String.format(
                        "METER_NUMBER_MISMATCH: Meter photograph shows '%s' while electricity bill shows '%s'",
                        meterOcr.meterNumber(), activeBill.getExtractedMeterNumber()));
            } else {
                hasMatch = true;
            }
        }
        if (photoMeter != null && registeredMeter != null) {
            if (!photoMeter.equals(registeredMeter)) {
                hasMismatch = true;
                warnings.add(String.format(
                        "INSTALLATION_METER_MISMATCH: Meter photograph shows '%s' while registered meter is '%s'",
                        meterOcr.meterNumber(), installation.getMeterNumber()));
            } else {
                hasMatch = true;
            }
        }
        if (billMeter != null && registeredMeter != null) {
            if (!billMeter.equals(registeredMeter)) {
                hasMismatch = true;
                warnings.add(String.format(
                        "BILL_METER_MISMATCH: Electricity bill meter '%s' does not match registered meter '%s'",
                        activeBill.getExtractedMeterNumber(), installation.getMeterNumber()));
            } else {
                hasMatch = true;
            }
        }

        // 2. Compare bill service connection / consumer number with registered installation
        String billConsumerNo = activeBill != null ? normalizeId(activeBill.getExtractedConsumerNumber()) : null;
        String registeredConsumerNo = normalizeId(installation.getServiceConnectionNumber());
        if (billConsumerNo != null && registeredConsumerNo != null) {
            if (!billConsumerNo.equals(registeredConsumerNo)) {
                hasMismatch = true;
                warnings.add(String.format(
                        "SERVICE_CONNECTION_MISMATCH: Electricity bill consumer/service number '%s' does not match registered '%s'",
                        activeBill.getExtractedConsumerNumber(), installation.getServiceConnectionNumber()));
            } else {
                hasMatch = true;
            }
        }

        // 3. Compare extracted meter reading with submitted generation only when units/measurement are comparable
        if (meterOcr != null && meterOcr.displayedReading() != null) {
            if (meterOcr.unit() != null && !isKwhUnit(meterOcr.unit())) {
                warnings.add(String.format(
                        "METER_UNIT_UNCERTAIN: Meter display unit '%s' is not kWh; skipping direct kWh comparison",
                        meterOcr.unit()));
            } else {
                BigDecimal displayed = meterOcr.displayedReading();
                BigDecimal diff = displayed.subtract(generationKwh).abs();
                BigDecimal tolerance = generationKwh.multiply(new BigDecimal("0.05"))
                        .max(new BigDecimal("2.000"));
                if (diff.compareTo(tolerance) <= 0) {
                    hasMatch = true;
                } else if (displayed.compareTo(generationKwh) < 0) {
                    hasMismatch = true;
                    warnings.add(String.format(
                            "METER_READING_MISMATCH: Extracted meter reading %.3f kWh is below submitted generation %.3f kWh",
                            displayed, generationKwh));
                } else {
                    warnings.add(String.format(
                            "METER_READING_DIFFERS: Extracted meter reading %.3f kWh differs from submitted period generation %.3f kWh (confirm whether display shows cumulative lifetime total)",
                            displayed, generationKwh));
                }
            }
        }

        // 7. Flag missing/unclear OCR fields and missing bill
        if (activeBill == null) {
            warnings.add("NO_ELECTRICITY_BILL: No electricity bill is uploaded for installation #" + installation.getId());
        } else if (activeBill.getOcrStatus() == VerificationStatus.OCR_FAILED) {
            warnings.add("BILL_OCR_UNAVAILABLE: " + (activeBill.getOcrRawNotes() != null
                    ? activeBill.getOcrRawNotes()
                    : "Electricity bill OCR could not extract readable fields."));
        } else if (billMeter == null && billConsumerNo == null) {
            warnings.add("MISSING_BILL_OCR_FIELD: Neither meter number nor service connection number could be extracted from the electricity bill.");
        }

        if (meterOcr == null || meterOcr.status() == VerificationStatus.OCR_FAILED) {
            warnings.add("METER_OCR_UNAVAILABLE: " + (meterOcr != null && meterOcr.notes() != null
                    ? meterOcr.notes()
                    : "Meter photograph OCR could not extract readable fields."));
        } else {
            if (photoMeter == null) {
                warnings.add("MISSING_METER_OCR_FIELD: Meter number/serial could not be identified in the meter photograph.");
            }
            if (meterOcr.displayedReading() == null) {
                warnings.add("MISSING_METER_OCR_FIELD: Meter reading value could not be identified in the meter photograph.");
            }
        }

        boolean missingAllMeterOcrFields = meterOcr != null
                && photoMeter == null
                && meterOcr.displayedReading() == null;

        VerificationStatus status;
        if (hasMismatch) {
            status = VerificationStatus.MISMATCH;
        } else if (meterOcr == null || meterOcr.status() == VerificationStatus.OCR_FAILED) {
            status = VerificationStatus.OCR_FAILED;
        } else if (missingAllMeterOcrFields) {
            status = VerificationStatus.INSUFFICIENT_DATA;
        } else if (hasMatch) {
            status = VerificationStatus.MATCHED;
        } else {
            status = VerificationStatus.INSUFFICIENT_DATA;
        }

        String serializedWarnings = warnings.isEmpty() ? null : serializeLines(warnings);
        return new VerificationAssessment(
                numeric,
                status,
                List.copyOf(warnings),
                serializedWarnings
        );
    }

    public AnomalyAssessment assess(
            Installation installation,
            LocalDate periodStart,
            LocalDate periodEnd,
            BigDecimal generationKwh,
            BigDecimal consumptionKwh) {

        List<String> flags = new ArrayList<>();
        List<String> reasons = new ArrayList<>();

        long days = ChronoUnit.DAYS.between(periodStart, periodEnd) + 1;

        if (installation.getType() == InstallationType.SOLAR && installation.getCapacityKw() != null) {
            BigDecimal maxExpected = installation.getCapacityKw()
                    .multiply(HOURS_PER_DAY)
                    .multiply(BigDecimal.valueOf(days))
                    .multiply(capacityPlausibilityFactor)
                    .setScale(3, RoundingMode.HALF_UP);

            if (generationKwh.compareTo(maxExpected) > 0) {
                flags.add(QualityFlag.EXCEEDS_CAPACITY);
                reasons.add(String.format(
                        "CAPACITY_EXCEEDED: Generation %.3f kWh exceeds capacity plausibility limit %.3f kWh "
                                + "(%.2f kW x 24h x %d days x %.2f factor)",
                        generationKwh, maxExpected, installation.getCapacityKw(), days, capacityPlausibilityFactor));
            }
        }

        List<EnergyReading> priorApproved = readingRepository
                .findApprovedBeforePeriod(installation.getId(), periodStart);

        List<EnergyReading> comparableWindow = priorApproved.stream()
                .limit(historicalWindowSize)
                .toList();

        if (comparableWindow.size() >= minComparableReadings) {
            BigDecimal genBaseline = calculateRollingAverageExpected(comparableWindow, days, true);
            checkHistoricalDeviation(
                    "HISTORICAL_GENERATION_ANOMALY",
                    "Generation",
                    generationKwh,
                    genBaseline,
                    comparableWindow.size(),
                    flags,
                    reasons);

            BigDecimal consBaseline = calculateRollingAverageExpected(comparableWindow, days, false);
            checkHistoricalDeviation(
                    "HISTORICAL_CONSUMPTION_ANOMALY",
                    "Consumption",
                    consumptionKwh,
                    consBaseline,
                    comparableWindow.size(),
                    flags,
                    reasons);
        }

        if (!priorApproved.isEmpty()) {
            EnergyReading latestPrior = priorApproved.get(0);
            long gapDays = ChronoUnit.DAYS.between(latestPrior.getPeriodEnd(), periodStart) - 1;
            if (gapDays > 0) {
                flags.add(QualityFlag.MISSING_PERIOD);
                reasons.add(String.format(
                        "MISSING_PERIOD: Gap of %d day(s) after prior approved period ending %s",
                        gapDays, latestPrior.getPeriodEnd()));
            }
        }

        if (reasons.isEmpty()) {
            return new AnomalyAssessment(false, List.of(), null, null, null);
        }

        String primaryFlag = flags.isEmpty() ? null : flags.get(0);
        String serializedReasons = serializeLines(reasons);
        String summaryNote = String.join("; ", reasons);
        if (summaryNote.length() > MAX_NOTE_STORAGE_LENGTH) {
            summaryNote = summaryNote.substring(0, MAX_NOTE_STORAGE_LENGTH - 3) + "...";
        }

        return new AnomalyAssessment(true, List.copyOf(reasons), serializedReasons, primaryFlag, summaryNote);
    }

    private BigDecimal calculateRollingAverageExpected(
            List<EnergyReading> comparableWindow,
            long currentDays,
            boolean generation) {
        BigDecimal totalDailyRate = BigDecimal.ZERO;
        for (EnergyReading prior : comparableWindow) {
            long priorDays = ChronoUnit.DAYS.between(prior.getPeriodStart(), prior.getPeriodEnd()) + 1;
            BigDecimal value = generation ? prior.getGenerationKwh() : prior.getConsumptionKwh();
            BigDecimal dailyRate = value.divide(BigDecimal.valueOf(Math.max(1, priorDays)), 6, RoundingMode.HALF_UP);
            totalDailyRate = totalDailyRate.add(dailyRate);
        }
        BigDecimal avgDailyRate = totalDailyRate.divide(
                BigDecimal.valueOf(comparableWindow.size()), 6, RoundingMode.HALF_UP);
        return avgDailyRate.multiply(BigDecimal.valueOf(currentDays)).setScale(3, RoundingMode.HALF_UP);
    }

    private void checkHistoricalDeviation(
            String reasonCode,
            String metricLabel,
            BigDecimal actual,
            BigDecimal baseline,
            int sampleSize,
            List<String> flags,
            List<String> reasons) {
        if (baseline.compareTo(BigDecimal.ZERO) > 0
                && actual.compareTo(baseline.multiply(highDeviationMultiplier)) > 0) {
            addJumpFlagOnce(flags);
            reasons.add(String.format(
                    "%s: %s %.3f kWh significantly exceeds rolling average baseline %.3f kWh across %d prior approved readings",
                    reasonCode, metricLabel, actual, baseline, sampleSize));
            return;
        }
        if (baseline.compareTo(minBaselineKwh) >= 0
                && actual.compareTo(baseline.multiply(lowDeviationRatio)) < 0) {
            addJumpFlagOnce(flags);
            reasons.add(String.format(
                    "%s: %s %.3f kWh is significantly below rolling average baseline %.3f kWh across %d prior approved readings",
                    reasonCode, metricLabel, actual, baseline, sampleSize));
        }
    }

    private void addJumpFlagOnce(List<String> flags) {
        if (!flags.contains(QualityFlag.JUMP)) {
            flags.add(QualityFlag.JUMP);
        }
    }

    private String normalizeId(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String normalized = raw.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
        return normalized.isEmpty() ? null : normalized;
    }

    private boolean isKwhUnit(String unit) {
        String normalized = unit.trim().toLowerCase(Locale.ROOT).replace(" ", "");
        return normalized.equals("kwh") || normalized.equals("kw·h") || normalized.equals("kilowatt-hour");
    }

    private String serializeLines(List<String> lines) {
        StringBuilder sb = new StringBuilder();
        for (String line : lines) {
            String clean = line.replace('\n', ' ').replace('\r', ' ').trim();
            if (clean.isEmpty()) {
                continue;
            }
            if (!sb.isEmpty()) {
                if (sb.length() + 1 + clean.length() > MAX_REASON_STORAGE_LENGTH) {
                    break;
                }
                sb.append('\n');
            } else if (clean.length() > MAX_REASON_STORAGE_LENGTH) {
                clean = clean.substring(0, MAX_REASON_STORAGE_LENGTH - 3) + "...";
            }
            sb.append(clean);
        }
        return sb.toString();
    }

    public static List<String> deserializeReasons(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return raw.lines()
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    public record AnomalyAssessment(
            boolean anomalyDetected,
            List<String> reasons,
            String serializedReasons,
            String primaryFlag,
            String summaryNote
    ) {}

    public record VerificationAssessment(
            AnomalyAssessment anomaly,
            VerificationStatus verificationStatus,
            List<String> verificationWarnings,
            String serializedWarnings
    ) {}
}
