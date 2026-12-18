package com.sunshare.purchase;

import com.sunshare.auth.User;
import com.sunshare.listing.EnergyListing;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Entity
@Table(name = "energy_purchases")
public class EnergyPurchase {

    public enum PurchaseStatus {
        CONFIRMED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    private EnergyListing listing;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @Column(name = "quantity_kwh", nullable = false, precision = 12, scale = 3)
    private BigDecimal quantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private PurchaseStatus status = PurchaseStatus.CONFIRMED;

    @Column(name = "purchased_at", nullable = false, updatable = false)
    private LocalDateTime purchasedAt;

    public EnergyPurchase() {
    }

    public EnergyPurchase(EnergyListing listing, User buyer, BigDecimal quantity) {
        this.listing = listing;
        this.buyer = buyer;
        this.quantity = quantity;
        this.status = PurchaseStatus.CONFIRMED;
    }

    @PrePersist
    protected void onCreate() {
        if (this.purchasedAt == null) {
            this.purchasedAt = LocalDateTime.now(ZoneOffset.UTC);
        }
        if (this.status == null) {
            this.status = PurchaseStatus.CONFIRMED;
        }
    }

    public Long getId() {
        return id;
    }

    public EnergyListing getListing() {
        return listing;
    }

    public void setListing(EnergyListing listing) {
        this.listing = listing;
    }

    public User getBuyer() {
        return buyer;
    }

    public void setBuyer(User buyer) {
        this.buyer = buyer;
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
