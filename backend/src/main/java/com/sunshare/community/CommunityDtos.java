package com.sunshare.community;

import com.sunshare.auth.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class CommunityDtos {

    public record CreatePostRequest(
            @NotBlank(message = "Title is required")
            @Size(max = 150, message = "Title must not exceed 150 characters")
            String title,

            @NotBlank(message = "Description is required")
            @Size(max = 2000, message = "Description must not exceed 2000 characters")
            String description,

            @NotBlank(message = "Category is required")
            @Size(max = 40, message = "Category must not exceed 40 characters")
            String category
    ) {}

    public record ModeratePostRequest(
            @NotNull(message = "Moderation status is required")
            PostStatus status,

            @Size(max = 300, message = "Reason must not exceed 300 characters")
            String reason
    ) {}

    public record CommunityPostResponse(
            Long id,
            Long authorId,
            String authorName,
            Role authorRole,
            String title,
            String description,
            String category,
            PostStatus status,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static CommunityPostResponse from(CommunityPost post) {
            return new CommunityPostResponse(
                    post.getId(),
                    post.getAuthor().getId(),
                    post.getAuthor().getName(),
                    post.getAuthor().getRole(),
                    post.getTitle(),
                    post.getDescription(),
                    post.getCategory(),
                    post.getStatus(),
                    post.getCreatedAt(),
                    post.getUpdatedAt()
            );
        }
    }
}
