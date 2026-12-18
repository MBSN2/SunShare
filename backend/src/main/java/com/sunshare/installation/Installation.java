
package com.sunshare.installation;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.sunshare.auth.User;
import jakarta.persistence.*;

import java.math.BigDecimal;
package com.sunshare.installation;

import com.sunshare.auth.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "installations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Installation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "type", length = 30)
    private String installationName;

    @Column(name = "area", length = 100)
    private String location;

    @Column(name = "capacity_kw", precision = 10, scale = 2)
    private BigDecimal capacity;

    @Column(name = "commissioned_on")
    private LocalDate installationDate;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    private User user;

    public Installation() {
    }

    public Installation(String installationName, String location,
                        BigDecimal capacity, LocalDate installationDate,
                        User user) {
        this.installationName = installationName;
        this.location = location;
        this.capacity = capacity;
        this.installationDate = installationDate;
        this.user = user;
    }

    public Long getId() {
        return id;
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

    public BigDecimal getCapacity() {
        return capacity;
    }

    public void setCapacity(BigDecimal capacity) {
        this.capacity = capacity;
    }

    public LocalDate getInstallationDate() {
        return installationDate;
    }

    public void setInstallationDate(LocalDate installationDate) {
        this.installationDate = installationDate;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private InstallationType type;

    @Column(name = "capacity_kw", precision = 10, scale = 2)
    private BigDecimal capacityKw;

    @Column(name = "commissioned_on")
    private LocalDate commissionedOn;

    @Column(nullable = false, length = 100)
    private String area;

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
