package com.sunshare.reading;

import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationBill;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "energy_readings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EnergyReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "installation_id", nullable = false)
    private Installation installation;

    @Column(name = "period_start", nullable = false)
    private LocalDate periodStart;

    @Column(name = "period_end", nullable = false)
    private LocalDate periodEnd;

    @Column(name = "generation_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal generationKwh;

    @Column(name = "consumption_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal consumptionKwh;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReadingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReadingSource source;

    @Column(name = "image_path", length = 255)
    private String imagePath;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bill_id")
    private InstallationBill bill;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "approved_slot")
    private Integer approvedSlot;

    @Column(name = "pending_slot")
    private Integer pendingSlot;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supersedes_reading_id")
    private EnergyReading supersedesReading;

    @Column(name = "correction_reason", length = 500)
    private String correctionReason;

    @Column(name = "quality_flag", length = 40)
    private String qualityFlag;

    @Column(name = "quality_note", length = 500)
    private String qualityNote;

    @Builder.Default
    @Column(name = "anomaly_detected", nullable = false)
    private boolean anomalyDetected = false;

    @Column(name = "anomaly_reasons", length = 2000)
    private String anomalyReasons;

    @Enumerated(EnumType.STRING)
    @Column(name = "meter_ocr_status", length = 30)
    private VerificationStatus meterOcrStatus;

    @Column(name = "extracted_meter_number", length = 100)
    private String extractedMeterNumber;

    @Column(name = "extracted_meter_reading", precision = 12, scale = 3)
    private BigDecimal extractedMeterReading;

    @Column(name = "extracted_meter_unit", length = 30)
    private String extractedMeterUnit;

    @Column(name = "meter_ocr_notes", length = 1000)
    private String meterOcrNotes;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", length = 30)
    private VerificationStatus verificationStatus;

    @Column(name = "verification_warnings", length = 2000)
    private String verificationWarnings;

    @Version
    @Column(nullable = false)
    private Long version;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
