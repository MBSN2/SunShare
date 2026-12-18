package com.sunshare.community;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/community-posts")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    @PostMapping
    public ResponseEntity<CommunityDtos.CommunityPostResponse> createPost(
            @Valid @RequestBody CommunityDtos.CreatePostRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createPost(request));
    }

    @GetMapping
    public ResponseEntity<List<CommunityDtos.CommunityPostResponse>> listPosts(
            @RequestParam(required = false) PostStatus status,
            @RequestParam(required = false) String category) {
        return ResponseEntity.ok(communityService.listPosts(status, category));
    }

    @PatchMapping("/{id}/moderate")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<CommunityDtos.CommunityPostResponse> moderatePost(
            @PathVariable Long id,
            @Valid @RequestBody CommunityDtos.ModeratePostRequest request) {
        return ResponseEntity.ok(communityService.moderatePost(id, request));
    }
}
