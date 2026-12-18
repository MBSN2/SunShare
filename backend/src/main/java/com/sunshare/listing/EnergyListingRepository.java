package com.sunshare.listing;

import com.sunshare.listing.EnergyListing.ListingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EnergyListingRepository extends JpaRepository<EnergyListing, Long> {

    @Query("SELECT l FROM EnergyListing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "WHERE l.status = :status "
            + "ORDER BY l.createdAt DESC")
    List<EnergyListing> findByStatusWithDetails(@Param("status") ListingStatus status);

    @Query("SELECT l FROM EnergyListing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "WHERE l.prosumer.id = :prosumerId "
            + "ORDER BY l.createdAt DESC")
    List<EnergyListing> findByProsumerIdWithDetails(@Param("prosumerId") Long prosumerId);

    @Query("SELECT l FROM EnergyListing l "
            + "JOIN FETCH l.installation "
            + "JOIN FETCH l.prosumer "
            + "WHERE l.id = :id")
    Optional<EnergyListing> findByIdWithDetails(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM EnergyListing l WHERE l.id = :id")
    Optional<EnergyListing> findByIdForUpdate(@Param("id") Long id);

    List<EnergyListing> findByInstallationId(Long installationId);
}
