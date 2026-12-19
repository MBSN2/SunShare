package com.sunshare.prosumer;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.auth.UserRepository;
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.notification.NotificationService;
import com.sunshare.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProsumerApplicationService {

    private static final String NOT_SUBMITTED_STATUS = "NOT_SUBMITTED";

    private final ProsumerApplicationRepository applicationRepository;
    private final UserRepository userRepository;
    private final SecurityUtils securityUtils;
    private final NotificationService notificationService;

    @Transactional
    public ProsumerApplicationDtos.ProsumerApplicationResponse submitApplication(
            ProsumerApplicationDtos.SubmitProsumerApplicationRequest request) {
        User member = securityUtils.getCurrentUser();
        if (member.getRole() != Role.MEMBER) {
            throw new AccessDeniedException("Only MEMBER users can submit a prosumer verification application");
        }

        if (applicationRepository.existsByMemberIdAndStatus(member.getId(), ProsumerApplicationStatus.PENDING)) {
            throw new ConflictException("You already have a pending prosumer application under review");
        }

        if (applicationRepository.existsByMemberIdAndStatus(member.getId(), ProsumerApplicationStatus.APPROVED)) {
            throw new ConflictException("Your prosumer application has already been approved");
        }

        ProsumerApplication application = ProsumerApplication.builder()
                .member(member)
                .solarCapacity(request.solarCapacity())
                .installationAddress(request.installationAddress().trim())
                .serviceNumber(request.serviceNumber().trim())
                .detailsVerified(false)
                .installationDetailsVerified(false)
                .serviceNumberVerified(false)
                .status(ProsumerApplicationStatus.PENDING)
                .build();

        ProsumerApplication saved = applicationRepository.save(application);
        return ProsumerApplicationDtos.ProsumerApplicationResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public ProsumerApplicationDtos.MemberApplicationStatusResponse getMyApplicationStatus() {
        User user = securityUtils.getCurrentUser();
        return applicationRepository.findFirstByMemberIdOrderBySubmittedAtDescIdDesc(user.getId())
                .map(app -> new ProsumerApplicationDtos.MemberApplicationStatusResponse(
                        app.getStatus().name(),
                        ProsumerApplicationDtos.ProsumerApplicationResponse.from(app)
                ))
                .orElseGet(() -> new ProsumerApplicationDtos.MemberApplicationStatusResponse(
                        NOT_SUBMITTED_STATUS,
                        null
                ));
    }

    @Transactional(readOnly = true)
    public List<ProsumerApplicationDtos.ProsumerApplicationResponse> listApplications(
            ProsumerApplicationStatus status) {
        requireCoordinator();
        List<ProsumerApplication> rows = status == null
                ? applicationRepository.findAllByOrderBySubmittedAtDescIdDesc()
                : applicationRepository.findByStatusOrderBySubmittedAtDescIdDesc(status);
        return rows.stream()
                .map(ProsumerApplicationDtos.ProsumerApplicationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProsumerApplicationDtos.ProsumerApplicationSummaryResponse getSummary() {
        requireCoordinator();
        long total = applicationRepository.count();
        long pending = applicationRepository.countByStatus(ProsumerApplicationStatus.PENDING);
        long approved = applicationRepository.countByStatus(ProsumerApplicationStatus.APPROVED);
        long rejected = applicationRepository.countByStatus(ProsumerApplicationStatus.REJECTED);
        return new ProsumerApplicationDtos.ProsumerApplicationSummaryResponse(
                total, pending, approved, rejected
        );
    }

    @Transactional(readOnly = true)
    public ProsumerApplicationDtos.ProsumerApplicationResponse getApplicationById(Long id) {
        requireCoordinator();
        ProsumerApplication application = findApplication(id);
        return ProsumerApplicationDtos.ProsumerApplicationResponse.from(application);
    }

    @Transactional
    public ProsumerApplicationDtos.ProsumerApplicationResponse updateChecklist(
            Long id,
            ProsumerApplicationDtos.UpdateChecklistRequest request) {
        User coordinator = requireCoordinator();
        ProsumerApplication application = findApplication(id);
        validateCoordinatorCanReview(application, coordinator);

        application.setDetailsVerified(Boolean.TRUE.equals(request.detailsVerified()));
        application.setInstallationDetailsVerified(Boolean.TRUE.equals(request.installationDetailsVerified()));
        application.setServiceNumberVerified(Boolean.TRUE.equals(request.serviceNumberVerified()));
        if (request.coordinatorRemarks() != null) {
            String trimmed = request.coordinatorRemarks().trim();
            application.setCoordinatorRemarks(trimmed.isEmpty() ? null : trimmed);
        }

        ProsumerApplication saved = applicationRepository.save(application);
        return ProsumerApplicationDtos.ProsumerApplicationResponse.from(saved);
    }

    @Transactional
    public ProsumerApplicationDtos.ProsumerApplicationResponse approveApplication(
            Long id,
            ProsumerApplicationDtos.ApproveApplicationRequest request) {
        User coordinator = requireCoordinator();
        ProsumerApplication application = findApplication(id);
        validateCoordinatorCanReview(application, coordinator);

        // Backend independently enforces all three verification checks; never trusts client button state
        if (!application.allChecksVerified()) {
            throw new BadRequestException(
                    "All three verification checklist items must be completed before approving a prosumer");
        }

        User member = userRepository.findById(application.getMember().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Applicant user not found"));

        if (member.getRole() != Role.MEMBER) {
            throw new ConflictException("Applicant account is not in MEMBER role and cannot be promoted");
        }

        member.setRole(Role.PROSUMER);
        userRepository.save(member);

        if (request != null && request.coordinatorRemarks() != null) {
            String trimmed = request.coordinatorRemarks().trim();
            application.setCoordinatorRemarks(trimmed.isEmpty() ? null : trimmed);
        }
        application.setRejectionReason(null);
        application.setStatus(ProsumerApplicationStatus.APPROVED);
        application.setReviewedBy(coordinator);
        application.setReviewedAt(Instant.now());

        ProsumerApplication saved = applicationRepository.save(application);
        notificationService.notifyUser(
                member,
                "Your Prosumer verification application (#" + saved.getId()
                        + ") was approved. Your account role is now PROSUMER.");
        return ProsumerApplicationDtos.ProsumerApplicationResponse.from(saved);
    }

    @Transactional
    public ProsumerApplicationDtos.ProsumerApplicationResponse rejectApplication(
            Long id,
            ProsumerApplicationDtos.RejectApplicationRequest request) {
        User coordinator = requireCoordinator();
        ProsumerApplication application = findApplication(id);
        validateCoordinatorCanReview(application, coordinator);

        String reason = request != null && request.rejectionReason() != null
                ? request.rejectionReason().trim()
                : "";
        if (reason.isEmpty()) {
            throw new BadRequestException("A rejection reason is required when rejecting an application");
        }

        if (request.coordinatorRemarks() != null) {
            String remarks = request.coordinatorRemarks().trim();
            application.setCoordinatorRemarks(remarks.isEmpty() ? null : remarks);
        }
        application.setRejectionReason(reason);
        application.setStatus(ProsumerApplicationStatus.REJECTED);
        application.setReviewedBy(coordinator);
        application.setReviewedAt(Instant.now());

        ProsumerApplication saved = applicationRepository.save(application);
        notificationService.notifyUser(
                application.getMember(),
                "Your Prosumer verification application (#" + saved.getId()
                        + ") was rejected. Reason: " + reason);
        return ProsumerApplicationDtos.ProsumerApplicationResponse.from(saved);
    }

    private User requireCoordinator() {
        User current = securityUtils.getCurrentUser();
        if (current.getRole() != Role.COORDINATOR) {
            throw new AccessDeniedException("Only COORDINATOR users can review prosumer applications");
        }
        return current;
    }

    private ProsumerApplication findApplication(Long id) {
        return applicationRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prosumer application not found: " + id));
    }

    private void validateCoordinatorCanReview(ProsumerApplication application, User coordinator) {
        if (application.getMember().getId().equals(coordinator.getId())) {
            throw new AccessDeniedException("Users cannot review or approve their own prosumer application");
        }
        if (application.getStatus() != ProsumerApplicationStatus.PENDING) {
            throw new ConflictException(
                    "Application #" + application.getId() + " has already been " + application.getStatus());
        }
    }
}
