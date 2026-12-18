package com.sunshare.energy.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class EnergyReadingRequest {

    private Long installationId;
    private LocalDate readingDate;
    private BigDecimal generatedEnergy;
    private BigDecimal consumedEnergy;

    public EnergyReadingRequest() {
    }

    public Long getInstallationId() {
        return installationId;
    }

    public void setInstallationId(Long installationId) {
        this.installationId = installationId;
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
}
