package com.sunshare.reading;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ReadingRepository extends JpaRepository<EnergyReading, Long> {

    Optional<EnergyReading> findByInstallationIdAndPeriodStartAndPendingSlot(
            Long installationId, LocalDate periodStart, Integer pendingSlot);

    Optional<EnergyReading> findByInstallationIdAndPeriodStartAndApprovedSlot(
            Long installationId, LocalDate periodStart, Integer approvedSlot);

    Optional<EnergyReading> findFirstByInstallationIdAndStatusAndPeriodStartLessThanOrderByPeriodEndDesc(
            Long installationId, ReadingStatus status, LocalDate periodStart);

    @Query("SELECT r FROM EnergyReading r JOIN FETCH r.installation i JOIN FETCH i.owner WHERE r.id = :id")
    Optional<EnergyReading> findByIdWithInstallationAndOwner(@Param("id") Long id);

    @Query(
            value = """
                    SELECT r FROM EnergyReading r
                    JOIN FETCH r.installation i
                    JOIN FETCH i.owner o
                    LEFT JOIN FETCH r.supersedesReading s
                    WHERE (:status IS NULL OR r.status = :status)
                      AND (:installationId IS NULL OR i.id = :installationId)
                      AND (:ownerId IS NULL OR o.id = :ownerId)
                    """,
            countQuery = """
                    SELECT COUNT(r) FROM EnergyReading r
                    WHERE (:status IS NULL OR r.status = :status)
                      AND (:installationId IS NULL OR r.installation.id = :installationId)
                      AND (:ownerId IS NULL OR r.installation.owner.id = :ownerId)
                    """
    )
    Page<EnergyReading> findFiltered(
            @Param("status") ReadingStatus status,
            @Param("installationId") Long installationId,
            @Param("ownerId") Long ownerId,
            Pageable pageable);

    @Query("""
            SELECT r FROM EnergyReading r
            JOIN FETCH r.installation i
            JOIN FETCH i.owner o
            WHERE r.status = com.sunshare.reading.ReadingStatus.APPROVED
              AND (:fromDate IS NULL OR r.periodEnd >= :fromDate)
              AND (:toDate IS NULL OR r.periodStart <= :toDate)
            ORDER BY r.periodStart ASC, r.id ASC
            """)
    List<EnergyReading> findApprovedInRange(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    @Query("""
            SELECT r FROM EnergyReading r
            JOIN FETCH r.installation i
            JOIN FETCH i.owner o
            WHERE r.status = com.sunshare.reading.ReadingStatus.APPROVED
              AND i.id = :installationId
              AND (:fromDate IS NULL OR r.periodEnd >= :fromDate)
              AND (:toDate IS NULL OR r.periodStart <= :toDate)
            ORDER BY r.periodStart ASC, r.id ASC
            """)
    List<EnergyReading> findApprovedByInstallationInRange(
            @Param("installationId") Long installationId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    @Query("""
            SELECT r FROM EnergyReading r
            JOIN FETCH r.installation i
            JOIN FETCH i.owner o
            LEFT JOIN FETCH r.supersedesReading s
            WHERE i.id = :installationId
            ORDER BY r.periodStart DESC, r.createdAt DESC
            """)
    List<EnergyReading> findByInstallationIdDetailed(@Param("installationId") Long installationId);
}
