package com.sunshare.reading;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReadingReviewRepository extends JpaRepository<ReadingReview, Long> {

    @Query("SELECT rr FROM ReadingReview rr JOIN FETCH rr.reviewer WHERE rr.reading.id = :readingId")
    Optional<ReadingReview> findByReadingIdWithReviewer(@Param("readingId") Long readingId);

    @Query("SELECT rr FROM ReadingReview rr JOIN FETCH rr.reviewer WHERE rr.reading.id IN :readingIds")
    List<ReadingReview> findByReadingIdInWithReviewer(@Param("readingIds") Collection<Long> readingIds);
}
