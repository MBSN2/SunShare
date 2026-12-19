package com.sunshare.prosumer;

import com.sunshare.auth.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "prosumer_applications")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProsumerApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id", nullable = false)
    private User member;

    @Column(name = "solar_capacity", nullable = false, precision = 10, scale = 2)
    private BigDecimal solarCapacity;

    @Column(name = "installation_address", nullable = false)
    private String installationAddress;

    @Column(name = "service_number", nullable = false, length = 100)
    private String serviceNumber;

    @Column(name = "details_verified", nullable = false)
    private boolean detailsVerified;

    @Column(name = "installation_details_verified", nullable = false)
    private boolean installationDetailsVerified;

    @Column(name = "service_number_verified", nullable = false)
    private boolean serviceNumberVerified;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProsumerApplicationStatus status;

    @Column(name = "coordinator_remarks", length = 1000)
    private String coordinatorRemarks;

    @Column(name = "rejection_reason", length = 1000)
    private String rejectionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "submitted_at", nullable = false, updatable = false)
    private Instant submittedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (submittedAt == null) {
            submittedAt = now;
        }
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public int countCompletedChecks() {
        int count = 0;
        if (detailsVerified) count++;
        if (installationDetailsVerified) count++;
        if (serviceNumberVerified) count++;
        return count;
    }

    public boolean allChecksVerified() {
        return detailsVerified && installationDetailsVerified && serviceNumberVerified;
    }
}
