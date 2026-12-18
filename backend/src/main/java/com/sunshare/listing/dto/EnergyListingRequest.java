package com.sunshare.listing.dto;

import java.math.BigDecimal;

public class EnergyListingRequest {

    private Long installationId;
    private BigDecimal quantity;

    public EnergyListingRequest() {
    }

    public Long getInstallationId() {
        return installationId;
    }

    public void setInstallationId(Long installationId) {
        this.installationId = installationId;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
}
