package com.sunshare.auth;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final AuthService authService;

    @GetMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<AuthDtos.UserSummary>> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(authService.listUsers(role, search));
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<AuthDtos.UserSummary> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody AuthDtos.UpdateUserRoleRequest request) {
        return ResponseEntity.ok(authService.updateUserRole(id, request));
    }
}
