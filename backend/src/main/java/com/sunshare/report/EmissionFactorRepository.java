package com.sunshare.report;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface EmissionFactorRepository extends JpaRepository<EmissionFactor, Long> {

    List<EmissionFactor> findAllByOrderByRegionAscEffectiveFromDesc();

    Optional<EmissionFactor> findFirstByRegionIgnoreCaseAndEffectiveFromLessThanEqualOrderByEffectiveFromDesc(
            String region, LocalDate effectiveFrom);

    boolean existsByRegionIgnoreCaseAndEffectiveFrom(String region, LocalDate effectiveFrom);
}
