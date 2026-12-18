package com.sunshare.installation;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.reading.OcrService;
import com.sunshare.reading.ReadingImageStorageService;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InstallationService {

    private final InstallationRepository installationRepository;
    private final InstallationBillRepository installationBillRepository;
    private final ReadingImageStorageService documentStorageService;
    private final OcrService ocrService;
    private final SecurityUtils securityUtils;

    @Transactional
    public InstallationDtos.InstallationResponse createInstallation(InstallationDtos.CreateInstallationRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        Installation saved = persistInstallation(currentUser, request);
        return InstallationDtos.InstallationResponse.from(saved, null, true);
    }

    @Transactional
    public InstallationDtos.InstallationResponse createInstallationWithBill(
            InstallationDtos.CreateInstallationRequest request,
            MultipartFile billFile) {
        User currentUser = securityUtils.getCurrentUser();
        ReadingImageStorageService.StoredDocument stored = documentStorageService.storeBill(billFile);
        try {
            Installation saved = persistInstallation(currentUser, request);
            InstallationBill savedBill = saveNewBillRecord(saved, currentUser, stored);
            return InstallationDtos.InstallationResponse.from(saved, savedBill, true);
        } catch (RuntimeException ex) {
            documentStorageService.deleteBillQuietly(stored.storedReference());
            throw ex;
        }
    }

    @Transactional
    public InstallationDtos.BillResponse uploadBill(Long installationId, MultipartFile billFile) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));
        verifyOwnerOrCoordinator(installation);
        User uploader = securityUtils.getCurrentUser();
        InstallationBill savedBill = attachBill(installation, uploader, billFile);
        return InstallationDtos.BillResponse.from(savedBill);
    }

    @Transactional
    public InstallationBill attachBill(Installation installation, User uploader, MultipartFile billFile) {
        ReadingImageStorageService.StoredDocument stored = documentStorageService.storeBill(billFile);
        try {
            installationBillRepository.findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(installation.getId())
                    .ifPresent(existing -> {
                        existing.setActive(false);
                        existing.setSupersededAt(Instant.now());
                        installationBillRepository.saveAndFlush(existing);
                    });

            return saveNewBillRecord(installation, uploader, stored);
        } catch (RuntimeException ex) {
            documentStorageService.deleteBillQuietly(stored.storedReference());
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public InstallationDtos.BillResponse getActiveBill(Long installationId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));
        verifyOwnerOrCoordinator(installation);

        InstallationBill bill = installationBillRepository
                .findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(installationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No active electricity bill found for installation: " + installationId));
        return InstallationDtos.BillResponse.from(bill);
    }

    @Transactional(readOnly = true)
    public List<InstallationDtos.BillResponse> listBills(Long installationId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));
        verifyOwnerOrCoordinator(installation);

        return installationBillRepository.findByInstallationIdOrderByUploadedAtDescIdDesc(installationId)
                .stream()
                .map(InstallationDtos.BillResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReadingImageStorageService.LoadedImage loadActiveBillFile(Long installationId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));
        verifyOwnerOrCoordinator(installation);

        InstallationBill bill = installationBillRepository
                .findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(installationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No active electricity bill found for installation: " + installationId));
        return documentStorageService.loadBill(bill.getFilePath());
    }

    @Transactional(readOnly = true)
    public ReadingImageStorageService.LoadedImage loadBillFile(Long installationId, Long billId) {
        Installation installation = installationRepository.findByIdWithOwner(installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + installationId));
        verifyOwnerOrCoordinator(installation);

        InstallationBill bill = installationBillRepository.findByIdAndInstallationId(billId, installationId)
                .orElseThrow(() -> new ResourceNotFoundException("Electricity bill not found: " + billId));
        return documentStorageService.loadBill(bill.getFilePath());
    }

    @Transactional(readOnly = true)
    public List<InstallationDtos.InstallationResponse> listInstallations(
            boolean mine,
            String area,
            InstallationType type) {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        List<Installation> results;
        if (mine) {
            results = installationRepository.findByOwnerIdWithOwner(principal.getId());
        } else {
            String normalizedArea = (area == null || area.isBlank()) ? null : area.trim();
            results = installationRepository.findFiltered(normalizedArea, type);
        }

        Map<Long, InstallationBill> activeBills = loadActiveBillMap(
                results.stream().map(Installation::getId).toList());

        return results.stream()
                .map(inst -> {
                    boolean canSeeBill = principal.getRole() == Role.COORDINATOR
                            || inst.getOwner().getId().equals(principal.getId());
                    return InstallationDtos.InstallationResponse.from(
                            inst, activeBills.get(inst.getId()), canSeeBill);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public InstallationDtos.InstallationResponse getInstallation(Long id) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean canSeeBill = principal.getRole() == Role.COORDINATOR
                || installation.getOwner().getId().equals(principal.getId());
        InstallationBill activeBill = installationBillRepository
                .findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(id)
                .orElse(null);
        return InstallationDtos.InstallationResponse.from(installation, activeBill, canSeeBill);
    }

    @Transactional
    public InstallationDtos.InstallationResponse updateInstallation(
            Long id,
            InstallationDtos.UpdateInstallationRequest request) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        verifyOwnerOrCoordinator(installation);

        BigDecimal normalizedCapacity = validateAndNormalizeCapacity(request.type(), request.capacityKw());
        installation.setType(request.type());
        installation.setCapacityKw(normalizedCapacity);
        installation.setCommissionedOn(request.commissionedOn());
        installation.setArea(request.area().trim());
        installation.setServiceConnectionNumber(trimToNull(request.serviceConnectionNumber()));
        installation.setMeterNumber(trimToNull(request.meterNumber()));

        Installation saved = installationRepository.save(installation);
        InstallationBill activeBill = installationBillRepository
                .findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(id)
                .orElse(null);
        return InstallationDtos.InstallationResponse.from(saved, activeBill, true);
    }

    @Transactional
    public void deleteInstallation(Long id) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        verifyOwnerOrCoordinator(installation);
        try {
            installationRepository.delete(installation);
            installationRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Cannot delete installation that already has energy readings or bills");
        }
    }

    private Installation persistInstallation(
            User owner,
            InstallationDtos.CreateInstallationRequest request) {
        if (request.type() == null) {
            throw new BadRequestException("Installation type is required");
        }
        if (request.area() == null || request.area().isBlank()) {
            throw new BadRequestException("Area is required");
        }
        BigDecimal normalizedCapacity = validateAndNormalizeCapacity(request.type(), request.capacityKw());

        Installation installation = Installation.builder()
                .owner(owner)
                .type(request.type())
                .capacityKw(normalizedCapacity)
                .commissionedOn(request.commissionedOn())
                .area(request.area().trim())
                .serviceConnectionNumber(trimToNull(request.serviceConnectionNumber()))
                .meterNumber(trimToNull(request.meterNumber()))
                .build();

        return installationRepository.save(installation);
    }

    private InstallationBill saveNewBillRecord(
            Installation installation,
            User uploader,
            ReadingImageStorageService.StoredDocument stored) {
        OcrService.BillOcrResult ocr = safeExtractBillOcr(stored);
        InstallationBill bill = InstallationBill.builder()
                .installation(installation)
                .uploadedBy(uploader)
                .filePath(stored.storedReference())
                .originalFilename(stored.originalFilename())
                .contentType(stored.mediaType().toString())
                .fileSizeBytes(stored.fileSizeBytes())
                .active(true)
                .ocrStatus(ocr.status())
                .extractedConsumerName(ocr.consumerName())
                .extractedConsumerNumber(ocr.serviceConnectionNumber())
                .extractedMeterNumber(ocr.meterNumber())
                .extractedBillingPeriod(ocr.billingPeriod())
                .extractedPrevReading(ocr.previousReading())
                .extractedCurrReading(ocr.currentReading())
                .extractedUnitsConsumed(ocr.unitsConsumed())
                .extractedImportUnits(ocr.importUnits())
                .extractedExportUnits(ocr.exportUnits())
                .ocrRawNotes(ocr.notes())
                .build();
        return installationBillRepository.save(bill);
    }

    private OcrService.BillOcrResult safeExtractBillOcr(ReadingImageStorageService.StoredDocument stored) {
        try {
            OcrService.BillOcrResult result = ocrService.extractElectricityBill(
                    stored.bytes(), stored.mediaType().toString());
            return result != null ? result : OcrService.BillOcrResult.failed("OCR service returned null");
        } catch (Exception ex) {
            return OcrService.BillOcrResult.failed("Bill OCR failed: " + ex.getMessage());
        }
    }

    private Map<Long, InstallationBill> loadActiveBillMap(List<Long> installationIds) {
        if (installationIds.isEmpty()) {
            return Map.of();
        }
        return installationBillRepository.findActiveByInstallationIds(installationIds).stream()
                .collect(Collectors.toMap(
                        b -> b.getInstallation().getId(),
                        Function.identity(),
                        (first, second) -> first));
    }

    private BigDecimal validateAndNormalizeCapacity(InstallationType type, BigDecimal capacityKw) {
        if (type == InstallationType.SOLAR) {
            if (capacityKw == null || capacityKw.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Solar installations must specify a positive capacityKw");
            }
            return capacityKw;
        }
        return null;
    }

    private void verifyOwnerOrCoordinator(Installation installation) {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean isOwner = installation.getOwner().getId().equals(principal.getId());
        boolean isCoordinator = principal.getRole() == Role.COORDINATOR;
        if (!isOwner && !isCoordinator) {
            throw new AccessDeniedException("Only the installation owner or a coordinator can access or modify this resource");
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
