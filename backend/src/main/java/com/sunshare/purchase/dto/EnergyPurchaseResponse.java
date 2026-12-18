package com.sunshare.purchase.dto;

import com.sunshare.purchase.EnergyPurchase.PurchaseStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class EnergyPurchaseResponse {

    private Long id;
    private Long listingId;
    private Long installationId;
    private String installationName;
    private String location;
    private String prosumerName;
    private Long buyerId;
    private String buyerName;
    private BigDecimal quantity;
    private PurchaseStatus status;
    private LocalDateTime purchasedAt;

    public EnergyPurchaseResponse() {
    }

    public EnergyPurchaseResponse(
            Long id,
            Long listingId,
            Long installationId,
            String installationName,
            String location,
            String prosumerName,
            Long buyerId,
            String buyerName,
            BigDecimal quantity,
            PurchaseStatus status,
            LocalDateTime purchasedAt) {
        this.id = id;
        this.listingId = listingId;
        this.installationId = installationId;
        this.installationName = installationName;
        this.location = location;
        this.prosumerName = prosumerName;
        this.buyerId = buyerId;
        this.buyerName = buyerName;
        this.quantity = quantity;
        this.status = status;
        this.purchasedAt = purchasedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getListingId() {
        return listingId;
    }

    public void setListingId(Long listingId) {
        this.listingId = listingId;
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

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getProsumerName() {
        return prosumerName;
    }

    public void setProsumerName(String prosumerName) {
        this.prosumerName = prosumerName;
    }

    public Long getBuyerId() {
        return buyerId;
    }

    public void setBuyerId(Long buyerId) {
        this.buyerId = buyerId;
    }

    public String getBuyerName() {
        return buyerName;
    }

    public void setBuyerName(String buyerName) {
        this.buyerName = buyerName;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public PurchaseStatus getStatus() {
        return status;
    }

    public void setStatus(PurchaseStatus status) {
        this.status = status;
    }

    public LocalDateTime getPurchasedAt() {
        return purchasedAt;
    }

    public void setPurchasedAt(LocalDateTime purchasedAt) {
        this.purchasedAt = purchasedAt;
    }
}
