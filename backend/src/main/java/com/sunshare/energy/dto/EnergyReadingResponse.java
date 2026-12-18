package com.sunshare.energy.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public class EnergyReadingResponse {

    private Long id;
    private Long installationId;
    private String installationName;
    private LocalDate readingDate;
    private BigDecimal generatedEnergy;
    private BigDecimal consumedEnergy;
    private BigDecimal surplusEnergy;
    private LocalDateTime createdAt;

    public EnergyReadingResponse() {
    }

    public EnergyReadingResponse(
            Long id,
            Long installationId,
            String installationName,
            LocalDate readingDate,
            BigDecimal generatedEnergy,
            BigDecimal consumedEnergy,
            BigDecimal surplusEnergy,
            LocalDateTime createdAt) {
        this.id = id;
        this.installationId = installationId;
        this.installationName = installationName;
        this.readingDate = readingDate;
        this.generatedEnergy = generatedEnergy;
        this.consumedEnergy = consumedEnergy;
        this.surplusEnergy = surplusEnergy;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getInstallationId() {
        return installationId;
    }

    public void setInstallationId(Long installationId) {
        this.installationId = installationId;
    }

    public String getInstallationName() {
        return installationName;
    }

    public void setInstallationName(String installationName) {
        this.installationName = installationName;
    }

    public LocalDate getReadingDate() {
        return readingDate;
    }

    public void setReadingDate(LocalDate readingDate) {
        this.readingDate = readingDate;
    }

    public BigDecimal getGeneratedEnergy() {
        return generatedEnergy;
    }

    public void setGeneratedEnergy(BigDecimal generatedEnergy) {
        this.generatedEnergy = generatedEnergy;
    }

    public BigDecimal getConsumedEnergy() {
        return consumedEnergy;
    }

    public void setConsumedEnergy(BigDecimal consumedEnergy) {
        this.consumedEnergy = consumedEnergy;
    }

    public BigDecimal getSurplusEnergy() {
        return surplusEnergy;
    }

    public void setSurplusEnergy(BigDecimal surplusEnergy) {
        this.surplusEnergy = surplusEnergy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
