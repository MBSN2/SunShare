package com.sunshare.auth;

import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.notification.NotificationService;
import com.sunshare.security.JwtService;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final SecurityUtils securityUtils;
    private final NotificationService notificationService;

    @Transactional
    public AuthDtos.AuthResponse register(AuthDtos.RegisterRequest request) {
        if (request.role() != null && request.role() != Role.MEMBER) {
            throw new AccessDeniedException("Self-registration is restricted to MEMBER accounts only");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists");
        }

        User user = User.builder()
                .name(request.name().trim())
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(Role.MEMBER)
                .build();

        User saved = userRepository.save(user);
        UserPrincipal principal = new UserPrincipal(saved);
        String token = jwtService.generateToken(principal);
        return new AuthDtos.AuthResponse(token, AuthDtos.UserSummary.from(saved));
    }

    @Transactional(readOnly = true)
    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        String token = jwtService.generateToken(principal);
        User user = userRepository.findById(principal.getId())
                .orElseThrow();
        return new AuthDtos.AuthResponse(token, AuthDtos.UserSummary.from(user));
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserSummary currentUser() {
        return AuthDtos.UserSummary.from(securityUtils.getCurrentUser());
    }

    @Transactional(readOnly = true)
    public List<AuthDtos.UserSummary> listUsers(Role role, String search) {
        String query = search != null ? search.trim().toLowerCase() : "";
        return userRepository.findAllByOrderByCreatedAtDescIdDesc().stream()
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> query.isEmpty()
                        || u.getName().toLowerCase().contains(query)
                        || u.getEmail().toLowerCase().contains(query))
                .map(AuthDtos.UserSummary::from)
                .toList();
    }

    @Transactional
    public AuthDtos.UserSummary updateUserRole(Long userId, AuthDtos.UpdateUserRoleRequest request) {
        User actor = securityUtils.getCurrentUser();
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        if (target.getId().equals(actor.getId())) {
            throw new BadRequestException("Coordinators cannot modify their own role");
        }
        if (target.getRole() == Role.COORDINATOR || request.role() == Role.COORDINATOR) {
            throw new BadRequestException("Only MEMBER and PROSUMER role transitions are permitted");
        }

        Role previousRole = target.getRole();
        target.setRole(request.role());
        User saved = userRepository.save(target);

        if (previousRole != saved.getRole()) {
            String message = saved.getRole() == Role.PROSUMER
                    ? "Your account has been elevated to Prosumer by a cooperative coordinator. You can now register installations and submit energy readings."
                    : "Your account role was updated to Member by a cooperative coordinator.";
            notificationService.notifyUser(saved, message);
        }

        return AuthDtos.UserSummary.from(saved);
    }
}
