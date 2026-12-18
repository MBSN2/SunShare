package com.sunshare.installation;

import com.sunshare.auth.User;
import com.sunshare.reading.VerificationStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "installation_bills")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstallationBill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "installation_id", nullable = false)
    private Installation installation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "uploaded_by_id", nullable = false)
    private User uploadedBy;

    @Column(name = "file_path", nullable = false, length = 255)
    private String filePath;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "file_size_bytes", nullable = false)
    private Long fileSizeBytes;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "ocr_status", nullable = false, length = 30)
    private VerificationStatus ocrStatus;

    @Column(name = "extracted_consumer_name", length = 150)
    private String extractedConsumerName;

    @Column(name = "extracted_consumer_number", length = 100)
    private String extractedConsumerNumber;

    @Column(name = "extracted_meter_number", length = 100)
    private String extractedMeterNumber;

    @Column(name = "extracted_billing_period", length = 120)
    private String extractedBillingPeriod;

    @Column(name = "extracted_prev_reading", precision = 12, scale = 3)
    private BigDecimal extractedPrevReading;

    @Column(name = "extracted_curr_reading", precision = 12, scale = 3)
    private BigDecimal extractedCurrReading;

    @Column(name = "extracted_units_consumed", precision = 12, scale = 3)
    private BigDecimal extractedUnitsConsumed;

    @Column(name = "extracted_import_units", precision = 12, scale = 3)
    private BigDecimal extractedImportUnits;

    @Column(name = "extracted_export_units", precision = 12, scale = 3)
    private BigDecimal extractedExportUnits;

    @Column(name = "ocr_raw_notes", length = 1000)
    private String ocrRawNotes;

    @Column(name = "uploaded_at", nullable = false, updatable = false)
    private Instant uploadedAt;

    @Column(name = "superseded_at")
    private Instant supersededAt;

    @PrePersist
    void onCreate() {
        if (uploadedAt == null) {
            uploadedAt = Instant.now();
        }
    }
}
