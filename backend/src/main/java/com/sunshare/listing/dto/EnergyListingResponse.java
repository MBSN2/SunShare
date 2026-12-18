package com.sunshare.listing.dto;

import com.sunshare.listing.EnergyListing.ListingStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class EnergyListingResponse {

    private Long id;
    private Long installationId;
    private String installationName;
    private String location;
    private String prosumerName;
    private BigDecimal listedQuantity;
    private BigDecimal availableQuantity;
    private ListingStatus status;
    private LocalDateTime createdAt;

    public EnergyListingResponse() {
    }

    public EnergyListingResponse(
            Long id,
            Long installationId,
            String installationName,
            String location,
            String prosumerName,
            BigDecimal listedQuantity,
            BigDecimal availableQuantity,
            ListingStatus status,
            LocalDateTime createdAt) {
        this.id = id;
        this.installationId = installationId;
        this.installationName = installationName;
        this.location = location;
        this.prosumerName = prosumerName;
        this.listedQuantity = listedQuantity;
        this.availableQuantity = availableQuantity;
        this.status = status;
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

    public BigDecimal getListedQuantity() {
        return listedQuantity;
    }

    public void setListedQuantity(BigDecimal listedQuantity) {
        this.listedQuantity = listedQuantity;
    }

    public BigDecimal getAvailableQuantity() {
        return availableQuantity;
    }

    public void setAvailableQuantity(BigDecimal availableQuantity) {
        this.availableQuantity = availableQuantity;
    }

    public ListingStatus getStatus() {
        return status;
    }

    public void setStatus(ListingStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
