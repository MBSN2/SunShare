package com.sunshare.energy;

import com.sunshare.installation.Installation;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "energy_readings")
public class EnergyReading {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "installation_id", nullable = false)
    private Installation installation;

    @Column(name = "period_start", nullable = false)
    private LocalDate readingDate;

    @Column(name = "period_end", nullable = false)
    private LocalDate periodEnd;

    @Column(name = "generation_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal generatedEnergy;

    @Column(name = "consumption_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal consumedEnergy;

    @Transient
    private BigDecimal surplusEnergy;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "APPROVED";

    @Column(name = "source", nullable = false, length = 20)
    private String source = "MANUAL";

    @Column(name = "version", nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public EnergyReading() {
    }

    public EnergyReading(
            Installation installation,
            LocalDate readingDate,
            BigDecimal generatedEnergy,
            BigDecimal consumedEnergy) {
        this.installation = installation;
        this.readingDate = readingDate;
        this.periodEnd = readingDate;
        this.generatedEnergy = generatedEnergy;
        this.consumedEnergy = consumedEnergy;
        this.surplusEnergy = calculateSurplus();
    }

    @PrePersist
    protected void onCreate() {
        if (this.periodEnd == null) {
            this.periodEnd = this.readingDate;
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        }
        if (this.status == null) {
            this.status = "APPROVED";
        }
        if (this.source == null) {
            this.source = "MANUAL";
        }
        if (this.version == null) {
            this.version = 0L;
        }
        this.surplusEnergy = calculateSurplus();
    }

    @PostLoad
    protected void onLoad() {
        this.surplusEnergy = calculateSurplus();
    }

    private BigDecimal calculateSurplus() {
        if (generatedEnergy == null || consumedEnergy == null) {
            return null;
        }
        return generatedEnergy.subtract(consumedEnergy);
    }

    public Long getId() {
        return id;
    }

    public Installation getInstallation() {
        return installation;
    }

    public void setInstallation(Installation installation) {
        this.installation = installation;
    }

    public LocalDate getReadingDate() {
        return readingDate;
    }

    public void setReadingDate(LocalDate readingDate) {
        this.readingDate = readingDate;
        if (this.periodEnd == null) {
            this.periodEnd = readingDate;
        }
    }

    public LocalDate getPeriodEnd() {
        return periodEnd;
    }

    public void setPeriodEnd(LocalDate periodEnd) {
        this.periodEnd = periodEnd;
    }

    public BigDecimal getGeneratedEnergy() {
        return generatedEnergy;
    }

    public void setGeneratedEnergy(BigDecimal generatedEnergy) {
        this.generatedEnergy = generatedEnergy;
        this.surplusEnergy = calculateSurplus();
    }

    public BigDecimal getConsumedEnergy() {
        return consumedEnergy;
    }

    public void setConsumedEnergy(BigDecimal consumedEnergy) {
        this.consumedEnergy = consumedEnergy;
        this.surplusEnergy = calculateSurplus();
    }

    public BigDecimal getSurplusEnergy() {
        if (surplusEnergy == null) {
            surplusEnergy = calculateSurplus();
        }
        return surplusEnergy;
    }

    public void setSurplusEnergy(BigDecimal surplusEnergy) {
        this.surplusEnergy = surplusEnergy;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public Long getVersion() {
        return version;
    }

    public void setVersion(Long version) {
        this.version = version;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
