package com.sunshare.purchase.dto;

import java.math.BigDecimal;

public class EnergyPurchaseRequest {

    private Long listingId;
    private BigDecimal quantity;

    public EnergyPurchaseRequest() {
    }

    public Long getListingId() {
        return listingId;
    }

    public void setListingId(Long listingId) {
        this.listingId = listingId;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }
}
