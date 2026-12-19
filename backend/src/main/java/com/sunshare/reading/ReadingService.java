package com.sunshare.reading;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationBill;
import com.sunshare.installation.InstallationBillRepository;
import com.sunshare.installation.InstallationRepository;
import com.sunshare.installation.InstallationService;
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
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReadingService {

    private final ReadingRepository readingRepository;
    private final ReadingReviewRepository readingReviewRepository;
    private final InstallationRepository installationRepository;
    private final InstallationBillRepository installationBillRepository;
    private final InstallationService installationService;
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;
    private final ReadingImageStorageService imageStorageService;
    private final AnomalyDetectionService anomalyDetectionService;
    private final OcrService ocrService;

    @Transactional
    public ReadingDtos.ReadingResponse submitReading(
            Long installationId,
            ReadingDtos.SubmitReadingRequest request,
            MultipartFile imageFile) {
        return submitReading(installationId, request, imageFile, null);
    }

    @Transactional
    public ReadingDtos.ReadingResponse submitReading(
            Long installationId,
            ReadingDtos.SubmitReadingRequest request,
            MultipartFile imageFile,
            MultipartFile billFile) {
        Installation installation = loadAndAuthorizeSubmission(installationId);
        validateReadingRequest(installation, request);
        EnergyReading supersedes = validateNoConflictsAndResolveSupersedes(installation.getId(), request);

        ReadingImageStorageService.StoredImage storedImage = imageStorageService.store(imageFile);
        InstallationBill attachedBill = null;
        try {
            if (billFile == null || billFile.isEmpty()) {
                throw new BadRequestException(
                        "Electricity bill image or document (JPG, JPEG, PNG, or PDF) is required along with meter photograph");
            }
            User uploader = securityUtils.getCurrentUser();
            attachedBill = installationService.attachBill(installation, uploader, billFile);
            OcrService.MeterOcrResult meterOcr = safeExtractMeterOcr(storedImage);

            EnergyReading saved = createPendingReading(
                    installation,
                    request,
                    ReadingSource.MANUAL,
                    storedImage.storedReference(),
                    attachedBill,
                    meterOcr,
                    supersedes
            );
            return ReadingDtos.ReadingResponse.from(saved, null);
        } catch (RuntimeException ex) {
            imageStorageService.deleteQuietly(storedImage.storedReference());
            if (attachedBill != null && billFile != null && !billFile.isEmpty()) {
                imageStorageService.deleteBillQuietly(attachedBill.getFilePath());
            }
            throw ex;
        }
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
                    validateReadingRequest(installation, rowRequest);
                    EnergyReading supersedes = validateNoConflictsAndResolveSupersedes(installation.getId(), rowRequest);
                    InstallationBill activeBill = installationBillRepository
                            .findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(installation.getId())
                            .orElse(null);
                    EnergyReading saved = createPendingReading(
                            installation,
                            rowRequest,
                            ReadingSource.CSV,
                            null,
                            activeBill,
                            null,
                            supersedes
                    );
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
    public List<ReadingDtos.ReadingResponse> listPendingReadings() {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        if (principal.getRole() != Role.COORDINATOR) {
            throw new AccessDeniedException("Only coordinators can view the pending review queue");
        }
        List<EnergyReading> pending = readingRepository.findPendingDetailed();
        return pending.stream()
                .map(r -> ReadingDtos.ReadingResponse.from(r, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public ReadingImageStorageService.LoadedImage loadReadingImage(Long readingId) {
        EnergyReading reading = readingRepository.findByIdWithInstallationAndOwner(readingId)
                .orElseThrow(() -> new ResourceNotFoundException("Energy reading not found: " + readingId));

        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean isCoordinator = principal.getRole() == Role.COORDINATOR;
        boolean isOwner = reading.getInstallation().getOwner().getId().equals(principal.getId());
        if (!isCoordinator && !isOwner) {
            throw new AccessDeniedException("Only coordinators or the installation owner can view this photograph");
        }

        return imageStorageService.load(reading.getImagePath());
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

        User reviewer = securityUtils.getCurrentUser();
        if (reviewer.getRole() != Role.COORDINATOR) {
            throw new AccessDeniedException("Only coordinators can review energy readings");
        }
        if (reading.getInstallation().getOwner().getId().equals(reviewer.getId())) {
            throw new AccessDeniedException("Installation owners cannot review their own readings");
        }
        if (reading.getStatus() != ReadingStatus.PENDING) {
            throw new ConflictException("Only PENDING readings can be reviewed (current status: " + reading.getStatus() + ")");
        }
        if (request.version() != null && !request.version().equals(reading.getVersion())) {
            throw new ConflictException("Reading has been modified concurrently. Please refresh and retry.");
        }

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
                .comment(trimToNull(request.comment()))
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
        if (principal.getRole() == Role.MEMBER) {
            throw new AccessDeniedException("Members cannot submit energy readings");
        }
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
            ReadingSource source,
            String imagePath,
            InstallationBill activeBill,
            OcrService.MeterOcrResult meterOcr,
            EnergyReading supersedes) {

        AnomalyDetectionService.VerificationAssessment verification = anomalyDetectionService.verifySubmission(
                installation,
                activeBill,
                request.periodStart(),
                request.periodEnd(),
                request.generationKwh(),
                request.consumptionKwh(),
                meterOcr
        );
        AnomalyDetectionService.AnomalyAssessment anomaly = verification.anomaly();

        Instant now = Instant.now();
        EnergyReading reading = EnergyReading.builder()
                .installation(installation)
                .periodStart(request.periodStart())
                .periodEnd(request.periodEnd())
                .generationKwh(request.generationKwh().setScale(3, RoundingMode.HALF_UP))
                .consumptionKwh(request.consumptionKwh().setScale(3, RoundingMode.HALF_UP))
                .status(ReadingStatus.PENDING)
                .source(source)
                .imagePath(imagePath)
                .bill(activeBill)
                .submittedAt(now)
                .pendingSlot(1)
                .approvedSlot(null)
                .supersedesReading(supersedes)
                .correctionReason(trimToNull(request.correctionReason()))
                .qualityFlag(anomaly.primaryFlag())
                .qualityNote(anomaly.summaryNote())
                .anomalyDetected(anomaly.anomalyDetected())
                .anomalyReasons(anomaly.serializedReasons())
                .meterOcrStatus(meterOcr != null ? meterOcr.status() : VerificationStatus.OCR_PENDING)
                .extractedMeterNumber(meterOcr != null ? trimToNull(meterOcr.meterNumber()) : null)
                .extractedMeterReading(meterOcr != null ? meterOcr.displayedReading() : null)
                .extractedMeterUnit(meterOcr != null ? trimToNull(meterOcr.unit()) : null)
                .meterOcrNotes(meterOcr != null ? trimToNull(meterOcr.notes()) : null)
                .verificationStatus(verification.verificationStatus())
                .verificationWarnings(verification.serializedWarnings())
                .build();

        return readingRepository.save(reading);
    }

    private OcrService.MeterOcrResult safeExtractMeterOcr(ReadingImageStorageService.StoredImage storedImage) {
        try {
            OcrService.MeterOcrResult result = ocrService.extractMeterPhoto(
                    storedImage.bytes(), storedImage.mediaType().toString());
            return result != null ? result : OcrService.MeterOcrResult.failed("OCR service returned null");
        } catch (Exception ex) {
            return OcrService.MeterOcrResult.failed("Meter OCR failed: " + ex.getMessage());
        }
    }

    private EnergyReading validateNoConflictsAndResolveSupersedes(
            Long installationId,
            ReadingDtos.SubmitReadingRequest request) {
        if (readingRepository.findByInstallationIdAndPeriodStartAndPendingSlot(
                installationId, request.periodStart(), 1).isPresent()) {
            throw new ConflictException(
                    "A PENDING reading already exists for installation #" + installationId
                            + " starting " + request.periodStart());
        }

        List<EnergyReading> overlappingPending = readingRepository.findOverlappingPending(
                installationId, request.periodStart(), request.periodEnd());
        if (!overlappingPending.isEmpty()) {
            throw new ConflictException(
                    "A PENDING reading overlaps period " + request.periodStart()
                            + " to " + request.periodEnd() + " for installation #" + installationId);
        }

        EnergyReading supersedes = resolveSupersedesTarget(installationId, request);

        List<EnergyReading> overlappingApproved = readingRepository.findOverlappingApproved(
                installationId, request.periodStart(), request.periodEnd());
        for (EnergyReading existingApproved : overlappingApproved) {
            if (supersedes == null || !existingApproved.getId().equals(supersedes.getId())) {
                throw new ConflictException(
                        "An APPROVED reading overlaps period " + request.periodStart()
                                + " to " + request.periodEnd() + " for installation #" + installationId);
            }
        }
        return supersedes;
    }

    private void validateReadingRequest(Installation installation, ReadingDtos.SubmitReadingRequest request) {
        if (request.periodStart() == null || request.periodEnd() == null) {
            throw new BadRequestException("periodStart and periodEnd are required");
        }
        if (request.generationKwh() == null || request.consumptionKwh() == null) {
            throw new BadRequestException("generationKwh and consumptionKwh are required");
        }
        if (request.periodEnd().isBefore(request.periodStart())) {
            throw new BadRequestException("periodEnd must be on or after periodStart");
        }
        LocalDate today = LocalDate.now();
        if (request.periodStart().isAfter(today) || request.periodEnd().isAfter(today)) {
            throw new BadRequestException(
                    "Reading period dates cannot be in the future (must be on or before " + today + ")");
        }
        if (request.generationKwh().compareTo(BigDecimal.ZERO) < 0
                || request.consumptionKwh().compareTo(BigDecimal.ZERO) < 0) {
            throw new BadRequestException("generationKwh and consumptionKwh must be non-negative");
        }
        if (request.correctionReason() != null && request.correctionReason().trim().length() > 500) {
            throw new BadRequestException("correctionReason must not exceed 500 characters");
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
}
