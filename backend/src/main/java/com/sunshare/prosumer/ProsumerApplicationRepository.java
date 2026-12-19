package com.sunshare.prosumer;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProsumerApplicationRepository extends JpaRepository<ProsumerApplication, Long> {

    @EntityGraph(attributePaths = {"member", "reviewedBy"})
    Optional<ProsumerApplication> findFirstByMemberIdOrderBySubmittedAtDescIdDesc(Long memberId);

    boolean existsByMemberIdAndStatus(Long memberId, ProsumerApplicationStatus status);

    @EntityGraph(attributePaths = {"member", "reviewedBy"})
    List<ProsumerApplication> findAllByOrderBySubmittedAtDescIdDesc();

    @EntityGraph(attributePaths = {"member", "reviewedBy"})
    List<ProsumerApplication> findByStatusOrderBySubmittedAtDescIdDesc(ProsumerApplicationStatus status);

    @EntityGraph(attributePaths = {"member", "reviewedBy"})
    Optional<ProsumerApplication> findDetailedById(Long id);

    long countByStatus(ProsumerApplicationStatus status);
}
