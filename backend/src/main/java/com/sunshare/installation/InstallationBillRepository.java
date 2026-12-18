package com.sunshare.installation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface InstallationBillRepository extends JpaRepository<InstallationBill, Long> {

    @Query("""
            SELECT b FROM InstallationBill b
            JOIN FETCH b.installation
            JOIN FETCH b.uploadedBy
            WHERE b.installation.id = :installationId AND b.active = true
            ORDER BY b.uploadedAt DESC, b.id DESC
            """)
    Optional<InstallationBill> findFirstByInstallationIdAndActiveTrueOrderByUploadedAtDesc(
            @Param("installationId") Long installationId);

    @Query("""
            SELECT b FROM InstallationBill b
            JOIN FETCH b.installation
            JOIN FETCH b.uploadedBy
            WHERE b.installation.id = :installationId
            ORDER BY b.uploadedAt DESC, b.id DESC
            """)
    List<InstallationBill> findByInstallationIdOrderByUploadedAtDescIdDesc(
            @Param("installationId") Long installationId);

    @Query("""
            SELECT b FROM InstallationBill b
            JOIN FETCH b.installation
            JOIN FETCH b.uploadedBy
            WHERE b.id = :id AND b.installation.id = :installationId
            """)
    Optional<InstallationBill> findByIdAndInstallationId(
            @Param("id") Long id,
            @Param("installationId") Long installationId);

    @Query("""
            SELECT b FROM InstallationBill b
            JOIN FETCH b.installation
            JOIN FETCH b.uploadedBy
            WHERE b.active = true
              AND b.installation.id IN :installationIds
            ORDER BY b.uploadedAt DESC, b.id DESC
            """)
    List<InstallationBill> findActiveByInstallationIds(@Param("installationIds") Collection<Long> installationIds);
}
