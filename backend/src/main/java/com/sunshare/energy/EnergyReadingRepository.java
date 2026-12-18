package com.sunshare.energy;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EnergyReadingRepository extends JpaRepository<EnergyReading, Long> {

    @Query("SELECT r FROM EnergyReading r JOIN FETCH r.installation i "
            + "WHERE i.user.id = :userId ORDER BY r.readingDate DESC, r.createdAt DESC")
    List<EnergyReading> findByUserIdWithInstallation(@Param("userId") Long userId);

    List<EnergyReading> findByInstallationId(Long installationId);
}
