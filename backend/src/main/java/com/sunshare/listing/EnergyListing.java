package com.sunshare.listing;

import com.sunshare.auth.User;
import com.sunshare.installation.Installation;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "energy_listings")
public class EnergyListing {

    public enum ListingStatus {
        AVAILABLE,
        FULLY_ALLOCATED,
        CLOSED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "installation_id", nullable = false)
    private Installation installation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prosumer_id", nullable = false)
    private User prosumer;

    @Column(name = "listed_quantity_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal listedQuantity;

    @Column(name = "available_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal availableQuantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private ListingStatus status = ListingStatus.AVAILABLE;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public EnergyListing() {
    }

    public EnergyListing(
            Installation installation,
            User prosumer,
            BigDecimal quantity) {
        this.installation = installation;
        this.prosumer = prosumer;
        this.listedQuantity = quantity;
        this.availableQuantity = quantity;
        this.status = ListingStatus.AVAILABLE;
    }

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        }
        if (this.status == null) {
            this.status = ListingStatus.AVAILABLE;
        }
        if (this.availableQuantity == null) {
            this.availableQuantity = this.listedQuantity;
        }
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

    public User getProsumer() {
        return prosumer;
    }

    public void setProsumer(User prosumer) {
        this.prosumer = prosumer;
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
