package com.sunshare.reading;

import com.sunshare.installation.Installation;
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
