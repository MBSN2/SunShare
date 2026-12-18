package com.sunshare.community;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.notification.NotificationService;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final CommunityRepository communityRepository;
    private final NotificationService notificationService;
    private final SecurityUtils securityUtils;

    @Transactional
    public CommunityDtos.CommunityPostResponse createPost(CommunityDtos.CreatePostRequest request) {
        User author = securityUtils.getCurrentUser();
        CommunityPost post = CommunityPost.builder()
                .author(author)
                .title(request.title().trim())
                .description(request.description().trim())
                .category(request.category().trim())
                .status(PostStatus.PENDING)
                .build();

        CommunityPost saved = communityRepository.save(post);
        return CommunityDtos.CommunityPostResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<CommunityDtos.CommunityPostResponse> listPosts(PostStatus status, String category) {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        String normalizedCategory = (category == null || category.isBlank()) ? null : category.trim();

        List<CommunityPost> posts;
        if (principal.getRole() == Role.COORDINATOR) {
            posts = communityRepository.findAllFiltered(status, normalizedCategory);
        } else {
            posts = communityRepository.findVisibleToUser(principal.getId(), status, normalizedCategory);
        }

        return posts.stream()
                .map(CommunityDtos.CommunityPostResponse::from)
                .toList();
    }

    @Transactional
    public CommunityDtos.CommunityPostResponse moderatePost(Long id, CommunityDtos.ModeratePostRequest request) {
        if (request.status() != PostStatus.PUBLISHED && request.status() != PostStatus.REJECTED) {
            throw new BadRequestException("Moderation status must be PUBLISHED or REJECTED");
        }

        CommunityPost post = communityRepository.findByIdWithAuthor(id)
                .orElseThrow(() -> new ResourceNotFoundException("Community post not found: " + id));

        post.setStatus(request.status());
        CommunityPost saved = communityRepository.save(post);

        String actionWord = request.status() == PostStatus.PUBLISHED ? "published" : "rejected";
        String reasonSuffix = (request.reason() != null && !request.reason().isBlank())
                ? " Note: " + request.reason().trim()
                : "";
        notificationService.notifyUser(
                post.getAuthor(),
                "Your community post \"" + post.getTitle() + "\" was " + actionWord + "." + reasonSuffix
        );

        return CommunityDtos.CommunityPostResponse.from(saved);
    }
}
