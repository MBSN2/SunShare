package com.sunshare.prosumer;

import com.sunshare.auth.Role;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public final class ProsumerApplicationDtos {

    private ProsumerApplicationDtos() {
    }

    public record SubmitProsumerApplicationRequest(
            @NotNull(message = "Solar panel capacity is required")
            @DecimalMin(value = "0.01", message = "Solar panel capacity must be greater than 0")
            @Digits(integer = 8, fraction = 2, message = "Solar panel capacity must have at most 2 decimal places")
            BigDecimal solarCapacity,

            @NotBlank(message = "Installation address is required")
            @Size(max = 255, message = "Installation address must not exceed 255 characters")
            String installationAddress,

            @NotBlank(message = "Electricity service number is required")
            @Size(max = 100, message = "Electricity service number must not exceed 100 characters")
            String serviceNumber
    ) {
    }

    public record UpdateChecklistRequest(
            @NotNull(message = "Member details verification flag is required")
            Boolean detailsVerified,

            @NotNull(message = "Installation details verification flag is required")
            Boolean installationDetailsVerified,

            @NotNull(message = "Service number verification flag is required")
            Boolean serviceNumberVerified,

            @Size(max = 1000, message = "Coordinator remarks must not exceed 1000 characters")
            String coordinatorRemarks
    ) {
    }

    public record ApproveApplicationRequest(
            @Size(max = 1000, message = "Coordinator remarks must not exceed 1000 characters")
            String coordinatorRemarks
    ) {
    }

    public record RejectApplicationRequest(
            @NotBlank(message = "Rejection reason is required")
            @Size(max = 1000, message = "Rejection reason must not exceed 1000 characters")
            String rejectionReason,

            @Size(max = 1000, message = "Coordinator remarks must not exceed 1000 characters")
            String coordinatorRemarks
    ) {
    }

    public record ProsumerApplicationResponse(
            Long id,
            Long memberId,
            String memberName,
            String memberEmail,
            Role memberRole,
            BigDecimal solarCapacity,
            String installationAddress,
            String serviceNumber,
            boolean detailsVerified,
            boolean installationDetailsVerified,
            boolean serviceNumberVerified,
            int completedChecks,
            ProsumerApplicationStatus status,
            String coordinatorRemarks,
            String rejectionReason,
            Long reviewedById,
            String reviewedByName,
            Instant submittedAt,
            Instant reviewedAt
    ) {
        public static ProsumerApplicationResponse from(ProsumerApplication app) {
            return new ProsumerApplicationResponse(
                    app.getId(),
                    app.getMember().getId(),
                    app.getMember().getName(),
                    app.getMember().getEmail(),
                    app.getMember().getRole(),
                    app.getSolarCapacity(),
                    app.getInstallationAddress(),
                    app.getServiceNumber(),
                    app.isDetailsVerified(),
                    app.isInstallationDetailsVerified(),
                    app.isServiceNumberVerified(),
                    app.countCompletedChecks(),
                    app.getStatus(),
                    app.getCoordinatorRemarks(),
                    app.getRejectionReason(),
                    app.getReviewedBy() != null ? app.getReviewedBy().getId() : null,
                    app.getReviewedBy() != null ? app.getReviewedBy().getName() : null,
                    app.getSubmittedAt(),
                    app.getReviewedAt()
            );
        }
    }

    public record MemberApplicationStatusResponse(
            String status,
            ProsumerApplicationResponse application
    ) {
    }

    public record ProsumerApplicationSummaryResponse(
            long totalApplications,
            long pendingApplications,
            long approvedApplications,
            long rejectedApplications
    ) {
    }
}
