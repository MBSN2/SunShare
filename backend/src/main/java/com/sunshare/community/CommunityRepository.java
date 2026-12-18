package com.sunshare.community;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CommunityRepository extends JpaRepository<CommunityPost, Long> {

    @Query("SELECT p FROM CommunityPost p JOIN FETCH p.author WHERE p.id = :id")
    Optional<CommunityPost> findByIdWithAuthor(@Param("id") Long id);

    @Query("""
            SELECT p FROM CommunityPost p
            JOIN FETCH p.author a
            WHERE (:status IS NULL OR p.status = :status)
              AND (:category IS NULL OR LOWER(p.category) = LOWER(:category))
            ORDER BY p.createdAt DESC
            """)
    List<CommunityPost> findAllFiltered(
            @Param("status") PostStatus status,
            @Param("category") String category);

    @Query("""
            SELECT p FROM CommunityPost p
            JOIN FETCH p.author a
            WHERE (p.status = com.sunshare.community.PostStatus.PUBLISHED OR a.id = :viewerId)
              AND (:status IS NULL OR p.status = :status)
              AND (:category IS NULL OR LOWER(p.category) = LOWER(:category))
            ORDER BY p.createdAt DESC
            """)
    List<CommunityPost> findVisibleToUser(
            @Param("viewerId") Long viewerId,
            @Param("status") PostStatus status,
            @Param("category") String category);
}
