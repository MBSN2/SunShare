package com.sunshare.reading;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationRepository;
import com.sunshare.installation.InstallationType;
import com.sunshare.notification.NotificationService;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReadingService {

    private static final BigDecimal MAX_REALISTIC_HOURS_PER_DAY = BigDecimal.valueOf(12);
    private static final BigDecimal JUMP_MULTIPLIER = BigDecimal.valueOf(3);
    private static final BigDecimal DROP_RATIO = new BigDecimal("0.20");
    private static final BigDecimal DROP_BASELINE_MIN = BigDecimal.TEN;

    private final ReadingRepository readingRepository;
    private final ReadingReviewRepository readingReviewRepository;
    private final InstallationRepository installationRepository;
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;

    @Transactional
    public ReadingDtos.ReadingResponse submitReading(
            Long installationId,
            ReadingDtos.SubmitReadingRequest request) {
        Installation installation = loadAndAuthorizeSubmission(installationId);
        EnergyReading saved = createPendingReading(installation, request, ReadingSource.MANUAL);
        return ReadingDtos.ReadingResponse.from(saved, null);
    }

    @Transactional
    public ReadingDtos.CsvImportResponse importCsv(Long installationId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("CSV file must not be empty");
        }
        Installation installation = loadAndAuthorizeSubmission(installationId);

        List<ReadingDtos.ReadingResponse> imported = new ArrayList<>();
        List<ReadingDtos.CsvRowError> errors = new ArrayList<>();
        Set<LocalDate> seenPeriodsInCsv = new HashSet<>();
        int totalRows = 0;

        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .setIgnoreHeaderCase(true)
                .setTrim(true)
                .setIgnoreEmptyLines(true)
                .build();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8));
             CSVParser parser = format.parse(reader)) {

            Map<String, Integer> headerMap = normalizeHeaders(parser.getHeaderMap());
            requireHeader(headerMap, "period_start", "periodstart");
            requireHeader(headerMap, "period_end", "periodend");
            requireHeader(headerMap, "generation_kwh", "generationkwh");
            requireHeader(headerMap, "consumption_kwh", "consumptionkwh");

            for (CSVRecord record : parser) {
                totalRows++;
                int rowNum = (int) record.getRecordNumber();
                String rawStart = getField(record, headerMap, "period_start", "periodstart");
                try {
                    LocalDate periodStart = LocalDate.parse(rawStart);
                    LocalDate periodEnd = LocalDate.parse(getField(record, headerMap, "period_end", "periodend"));
                    BigDecimal gen = new BigDecimal(getField(record, headerMap, "generation_kwh", "generationkwh"));
                    BigDecimal cons = new BigDecimal(getField(record, headerMap, "consumption_kwh", "consumptionkwh"));
                    String correctionReason = getOptionalField(record, headerMap, "correction_reason", "correctionreason");

                    if (!seenPeriodsInCsv.add(periodStart)) {
                        throw new ConflictException("Duplicate period_start in CSV batch: " + periodStart);
                    }

                    ReadingDtos.SubmitReadingRequest rowRequest = new ReadingDtos.SubmitReadingRequest(
                            periodStart,
                            periodEnd,
                            gen,
                            cons,
                            null,
                            correctionReason
                    );
                    EnergyReading saved = createPendingReading(installation, rowRequest, ReadingSource.CSV);
                    imported.add(ReadingDtos.ReadingResponse.from(saved, null));
                } catch (Exception ex) {
                    errors.add(new ReadingDtos.CsvRowError(rowNum, rawStart, ex.getMessage()));
                }
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new BadRequestException("Failed to read CSV file: " + ex.getMessage());
        }

        if (totalRows == 0) {
            throw new BadRequestException("CSV file contains no data rows");
        }

        return new ReadingDtos.CsvImportResponse(
                totalRows,
                imported.size(),
                errors.size(),
                imported,
                errors
        );
    }

    @Transactional(readOnly = true)
    public ReadingDtos.ReadingPageResponse listReadings(
            ReadingStatus status,
            Long installationId,
            boolean mine,
            int page,
            int size) {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        Long ownerFilter = null;
        if (principal.getRole() != Role.COORDINATOR || mine) {
            ownerFilter = principal.getId();
        }

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        Pageable pageable = PageRequest.of(
                safePage,
                safeSize,
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))
        );

        Page<EnergyReading> resultPage = readingRepository.findFiltered(status, installationId, ownerFilter, pageable);
        Map<Long, ReadingReview> reviewMap = loadReviewsByReadingIds(
                resultPage.getContent().stream().map(EnergyReading::getId).toList());

        List<ReadingDtos.ReadingResponse> content = resultPage.getContent().stream()
                .map(r -> ReadingDtos.ReadingResponse.from(r, reviewMap.get(r.getId())))
                .toList();

        return new ReadingDtos.ReadingPageResponse(
                content,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public List<ReadingDtos.ReadingResponse> listInstallationReadings(Long installationId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));

        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean isOwnerOrCoordinator = principal.getRole() == Role.COORDINATOR
                || installation.getOwner().getId().equals(principal.getId());

        List<EnergyReading> readings = readingRepository.findByInstallationIdDetailed(installationId);
        if (!isOwnerOrCoordinator) {
            readings = readings.stream()
                    .filter(r -> r.getStatus() == ReadingStatus.APPROVED)
                    .toList();
        }

        Map<Long, ReadingReview> reviewMap = loadReviewsByReadingIds(
                readings.stream().map(EnergyReading::getId).toList());

        return readings.stream()
                .map(r -> ReadingDtos.ReadingResponse.from(r, reviewMap.get(r.getId())))
                .toList();
    }

    @Transactional
    public ReadingDtos.ReadingResponse reviewReading(Long readingId, ReadingDtos.ReviewReadingRequest request) {
        EnergyReading reading = readingRepository.findByIdWithInstallationAndOwner(readingId)
                .orElseThrow(() -> new ResourceNotFoundException("Energy reading not found: " + readingId));

        if (reading.getStatus() != ReadingStatus.PENDING) {
            throw new ConflictException("Only PENDING readings can be reviewed (current status: " + reading.getStatus() + ")");
        }
        if (request.version() != null && !request.version().equals(reading.getVersion())) {
            throw new ConflictException("Reading has been modified concurrently. Please refresh and retry.");
        }

        User reviewer = securityUtils.getCurrentUser();

        if (request.decision() == ReviewDecision.APPROVED) {
            EnergyReading priorApproved = reading.getSupersedesReading();
            if (priorApproved == null) {
                priorApproved = readingRepository.findByInstallationIdAndPeriodStartAndApprovedSlot(
                        reading.getInstallation().getId(), reading.getPeriodStart(), 1
                ).orElse(null);
            }
            if (priorApproved != null && !priorApproved.getId().equals(reading.getId())) {
                priorApproved.setStatus(ReadingStatus.SUPERSEDED);
                priorApproved.setApprovedSlot(null);
                readingRepository.saveAndFlush(priorApproved);
            }
            reading.setStatus(ReadingStatus.APPROVED);
            reading.setPendingSlot(null);
            reading.setApprovedSlot(1);
        } else {
            reading.setStatus(ReadingStatus.REJECTED);
            reading.setPendingSlot(null);
            reading.setApprovedSlot(null);
        }

        EnergyReading savedReading = readingRepository.saveAndFlush(reading);

        ReadingReview review = ReadingReview.builder()
                .reading(savedReading)
                .reviewer(reviewer)
                .decision(request.decision())
                .comment(request.comment() != null && !request.comment().isBlank() ? request.comment().trim() : null)
                .build();
        ReadingReview savedReview = readingReviewRepository.save(review);

        String decisionVerb = request.decision() == ReviewDecision.APPROVED ? "approved" : "rejected";
        String commentNote = savedReview.getComment() != null ? " Comment: " + savedReview.getComment() : "";
        notificationService.notifyUser(
                savedReading.getInstallation().getOwner(),
                String.format(
                        "Your %s reading for installation #%d (%s to %s) was %s.%s",
                        savedReading.getSource().name().toLowerCase(),
                        savedReading.getInstallation().getId(),
                        savedReading.getPeriodStart(),
                        savedReading.getPeriodEnd(),
                        decisionVerb,
                        commentNote
                )
        );

        return ReadingDtos.ReadingResponse.from(savedReading, savedReview);
    }

    private Installation loadAndAuthorizeSubmission(Long installationId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));

        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean isOwner = installation.getOwner().getId().equals(principal.getId());
        boolean isCoordinator = principal.getRole() == Role.COORDINATOR;
        if (!isOwner && !isCoordinator) {
            throw new AccessDeniedException("Only the installation owner or a coordinator can submit readings");
        }
        return installation;
    }

    private EnergyReading createPendingReading(
            Installation installation,
            ReadingDtos.SubmitReadingRequest request,
            ReadingSource source) {
        validateReadingRequest(installation, request);

        if (readingRepository.findByInstallationIdAndPeriodStartAndPendingSlot(
                installation.getId(), request.periodStart(), 1).isPresent()) {
            throw new ConflictException(
                    "A PENDING reading already exists for installation #" + installation.getId()
                            + " starting " + request.periodStart());
        }

        EnergyReading supersedes = resolveSupersedesTarget(installation.getId(), request);
        QualityAssessment quality = assessQuality(installation, request);

        EnergyReading reading = EnergyReading.builder()
                .installation(installation)
                .periodStart(request.periodStart())
                .periodEnd(request.periodEnd())
                .generationKwh(request.generationKwh().setScale(3, RoundingMode.HALF_UP))
                .consumptionKwh(request.consumptionKwh().setScale(3, RoundingMode.HALF_UP))
                .status(ReadingStatus.PENDING)
                .source(source)
                .pendingSlot(1)
                .approvedSlot(null)
                .supersedesReading(supersedes)
                .correctionReason(trimToNull(request.correctionReason()))
                .qualityFlag(quality.flag())
                .qualityNote(quality.note())
                .build();

        return readingRepository.save(reading);
    }

    private void validateReadingRequest(Installation installation, ReadingDtos.SubmitReadingRequest request) {
        if (request.periodEnd().isBefore(request.periodStart())) {
            throw new BadRequestException("periodEnd must be on or after periodStart");
        }
        if (request.generationKwh().compareTo(BigDecimal.ZERO) < 0
                || request.consumptionKwh().compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("generationKwh and consumptionKwh must be non-negative");
        }
        if (installation.getType() == InstallationType.CONSUMPTION_METER
                && request.generationKwh().compareTo(BigDecimal.ZERO) > 0) {
            throw new BadRequestException("Consumption meter installations cannot report positive generation");
        }
    }

    private EnergyReading resolveSupersedesTarget(Long installationId, ReadingDtos.SubmitReadingRequest request) {
        Optional<EnergyReading> existingApproved = readingRepository
                .findByInstallationIdAndPeriodStartAndApprovedSlot(installationId, request.periodStart(), 1);

        String reason = trimToNull(request.correctionReason());

        if (existingApproved.isPresent()) {
            EnergyReading approved = existingApproved.get();
            if (reason == null) {
                throw new ConflictException(
                        "An APPROVED reading already exists for " + request.periodStart()
                                + ". Submit a correction with a correctionReason to supersede it.");
            }
            if (request.supersedesReadingId() != null && !request.supersedesReadingId().equals(approved.getId())) {
                throw new BadRequestException("supersedesReadingId does not match the active approved reading for this period");
            }
            return approved;
        }

        if (request.supersedesReadingId() != null) {
            EnergyReading target = readingRepository.findById(request.supersedesReadingId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Supersedes reading not found: " + request.supersedesReadingId()));
            if (!target.getInstallation().getId().equals(installationId)) {
                throw new BadRequestException("Supersedes reading belongs to a different installation");
            }
            if (reason == null) {
                throw new BadRequestException("correctionReason is required when superseding an existing reading");
            }
            return target;
        }

        return null;
    }

    private QualityAssessment assessQuality(Installation installation, ReadingDtos.SubmitReadingRequest request) {
        List<String> flags = new ArrayList<>();
        List<String> notes = new ArrayList<>();

        long days = ChronoUnit.DAYS.between(request.periodStart(), request.periodEnd()) + 1;
        if (installation.getType() == InstallationType.SOLAR && installation.getCapacityKw() != null) {
            BigDecimal maxExpected = installation.getCapacityKw()
                    .multiply(MAX_REALISTIC_HOURS_PER_DAY)
                    .multiply(BigDecimal.valueOf(days));
            if (request.generationKwh().compareTo(maxExpected) > 0) {
                flags.add(QualityFlag.EXCEEDS_CAPACITY);
                notes.add(String.format(
                        "Generation %.2f kWh exceeds capacity threshold %.2f kWh (%s kW x 12h x %d days)",
                        request.generationKwh(), maxExpected, installation.getCapacityKw(), days));
            }
        }

        Optional<EnergyReading> priorOpt = readingRepository
                .findFirstByInstallationIdAndStatusAndPeriodStartLessThanOrderByPeriodEndDesc(
                        installation.getId(), ReadingStatus.APPROVED, request.periodStart());

        if (priorOpt.isPresent()) {
            EnergyReading prior = priorOpt.get();
            boolean genJump = isAnomalousJump(prior.getGenerationKwh(), request.generationKwh());
            boolean consJump = isAnomalousJump(prior.getConsumptionKwh(), request.consumptionKwh());
            if (genJump || consJump) {
                flags.add(QualityFlag.JUMP);
                notes.add(String.format(
                        "Sharp variance vs prior approved period %s..%s (gen %.2f -> %.2f, cons %.2f -> %.2f)",
                        prior.getPeriodStart(), prior.getPeriodEnd(),
                        prior.getGenerationKwh(), request.generationKwh(),
                        prior.getConsumptionKwh(), request.consumptionKwh()));
            }

            long gapDays = ChronoUnit.DAYS.between(prior.getPeriodEnd(), request.periodStart()) - 1;
            if (gapDays > 0) {
                flags.add(QualityFlag.MISSING_PERIOD);
                notes.add(String.format(
                        "Gap of %d day(s) after prior approved period ending %s",
                        gapDays, prior.getPeriodEnd()));
            }
        }

        if (flags.isEmpty()) {
            return new QualityAssessment(null, null);
        }
        String primaryFlag = flags.get(0);
        String combinedNote = String.join("; ", notes);
        if (combinedNote.length() > 500) {
            combinedNote = combinedNote.substring(0, 497) + "...";
        }
        return new QualityAssessment(primaryFlag, combinedNote);
    }

    private boolean isAnomalousJump(BigDecimal prior, BigDecimal current) {
        if (prior == null || current == null) {
            return false;
        }
        if (prior.compareTo(BigDecimal.ZERO) > 0 && current.compareTo(prior.multiply(JUMP_MULTIPLIER)) > 0) {
            return true;
        }
        return prior.compareTo(DROP_BASELINE_MIN) > 0 && current.compareTo(prior.multiply(DROP_RATIO)) < 0;
    }

    private Map<Long, ReadingReview> loadReviewsByReadingIds(List<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return readingReviewRepository.findByReadingIdInWithReviewer(ids).stream()
                .collect(Collectors.toMap(rr -> rr.getReading().getId(), Function.identity()));
    }

    private Map<String, Integer> normalizeHeaders(Map<String, Integer> rawHeaders) {
        if (rawHeaders == null) {
            return Map.of();
        }
        Map<String, Integer> normalized = new HashMap<>();
        rawHeaders.forEach((k, v) -> normalized.put(k.trim().toLowerCase(), v));
        return normalized;
    }

    private void requireHeader(Map<String, Integer> headers, String... aliases) {
        for (String alias : aliases) {
            if (headers.containsKey(alias)) {
                return;
            }
        }
        throw new BadRequestException("Missing required CSV column: " + aliases[0]);
    }

    private String getField(CSVRecord record, Map<String, Integer> headers, String... aliases) {
        for (String alias : aliases) {
            Integer idx = headers.get(alias);
            if (idx != null) {
                return record.get(idx).trim();
            }
        }
        throw new BadRequestException("Missing CSV column: " + aliases[0]);
    }

    private String getOptionalField(CSVRecord record, Map<String, Integer> headers, String... aliases) {
        for (String alias : aliases) {
            Integer idx = headers.get(alias);
            if (idx != null && idx < record.size()) {
                return trimToNull(record.get(idx));
            }
        }
        return null;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record QualityAssessment(String flag, String note) {}
}
