
package com.sunshare.installation;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface InstallationRepository
        extends JpaRepository<Installation, Long> {

    List<Installation> findByUserId(Long userId);
package com.sunshare.installation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InstallationRepository extends JpaRepository<Installation, Long> {

    @Query("SELECT i FROM Installation i JOIN FETCH i.owner ORDER BY i.createdAt DESC")
    List<Installation> findAllWithOwner();

    @Query("SELECT i FROM Installation i JOIN FETCH i.owner WHERE i.owner.id = :ownerId ORDER BY i.createdAt DESC")
    List<Installation> findByOwnerIdWithOwner(@Param("ownerId") Long ownerId);

    @Query("SELECT i FROM Installation i JOIN FETCH i.owner WHERE i.id = :id")
    Optional<Installation> findByIdWithOwner(@Param("id") Long id);

    @Query("""
            SELECT i FROM Installation i JOIN FETCH i.owner
            WHERE (:area IS NULL OR LOWER(i.area) = LOWER(:area))
              AND (:type IS NULL OR i.type = :type)
            ORDER BY i.createdAt DESC
            """)
    List<Installation> findFiltered(@Param("area") String area, @Param("type") InstallationType type);
}
