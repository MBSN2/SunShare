
package com.sunshare.installation;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.auth.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class InstallationService {

    private final InstallationRepository installationRepository;
    private final UserRepository userRepository;

    public InstallationService(
            InstallationRepository installationRepository,
            UserRepository userRepository) {
        this.installationRepository = installationRepository;
        this.userRepository = userRepository;
    }

    public Installation addInstallation(
            String email,
            String name,
            String location,
            BigDecimal capacity,
            LocalDate date) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Installation name is required");
        }

        if (name.trim().length() > 30) {
            throw new IllegalArgumentException(
                    "Installation name must be at most 30 characters");
        }

        if (location == null || location.isBlank()) {
            throw new IllegalArgumentException(
                    "Location is required");
        }

        if (location.trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Location must be at most 100 characters");
        }

        if (capacity == null || capacity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Capacity must be greater than zero");
        }

        if (date == null) {
            throw new IllegalArgumentException(
                    "Installation date is required");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.PROSUMER) {
            throw new IllegalArgumentException(
                    "Only prosumers can register installations");
        }

        Installation installation = new Installation(
                name.trim(), location.trim(), capacity, date, user);

        return installationRepository.save(installation);
    }

    public List<Installation> getMyInstallations(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        return installationRepository.findByUserId(user.getId());
import com.sunshare.common.BadRequestException;
import com.sunshare.common.ConflictException;
import com.sunshare.common.ResourceNotFoundException;
import com.sunshare.security.SecurityUtils;
import com.sunshare.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class InstallationService {

    private final InstallationRepository installationRepository;
    private final SecurityUtils securityUtils;

    @Transactional
    public InstallationDtos.InstallationResponse createInstallation(InstallationDtos.CreateInstallationRequest request) {
        User currentUser = securityUtils.getCurrentUser();
        BigDecimal normalizedCapacity = validateAndNormalizeCapacity(request.type(), request.capacityKw());

        Installation installation = Installation.builder()
                .owner(currentUser)
                .type(request.type())
                .capacityKw(normalizedCapacity)
                .commissionedOn(request.commissionedOn())
                .area(request.area().trim())
                .build();

        Installation saved = installationRepository.save(installation);
        return InstallationDtos.InstallationResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<InstallationDtos.InstallationResponse> listInstallations(
            boolean mine,
            String area,
            InstallationType type) {
        List<Installation> results;
        if (mine) {
            Long ownerId = securityUtils.getCurrentPrincipal().getId();
            results = installationRepository.findByOwnerIdWithOwner(ownerId);
        } else {
            String normalizedArea = (area == null || area.isBlank()) ? null : area.trim();
            results = installationRepository.findFiltered(normalizedArea, type);
        }
        return results.stream()
                .map(InstallationDtos.InstallationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public InstallationDtos.InstallationResponse getInstallation(Long id) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        return InstallationDtos.InstallationResponse.from(installation);
    }

    @Transactional
    public InstallationDtos.InstallationResponse updateInstallation(
            Long id,
            InstallationDtos.UpdateInstallationRequest request) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        verifyOwnerOrCoordinator(installation);

        BigDecimal normalizedCapacity = validateAndNormalizeCapacity(request.type(), request.capacityKw());
        installation.setType(request.type());
        installation.setCapacityKw(normalizedCapacity);
        installation.setCommissionedOn(request.commissionedOn());
        installation.setArea(request.area().trim());

        Installation saved = installationRepository.save(installation);
        return InstallationDtos.InstallationResponse.from(saved);
    }

    @Transactional
    public void deleteInstallation(Long id) {
        Installation installation = installationRepository.findByIdWithOwner(id)
                .orElseThrow(() -> new ResourceNotFoundException("Installation not found: " + id));
        verifyOwnerOrCoordinator(installation);
        try {
            installationRepository.delete(installation);
            installationRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("Cannot delete installation that already has energy readings");
        }
    }

    private BigDecimal validateAndNormalizeCapacity(InstallationType type, BigDecimal capacityKw) {
        if (type == InstallationType.SOLAR) {
            if (capacityKw == null || capacityKw.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Solar installations must specify a positive capacityKw");
            }
            return capacityKw;
        }
        // CONSUMPTION_METER: capacity is optional and stored as NULL
        return null;
    }

    private void verifyOwnerOrCoordinator(Installation installation) {
        UserPrincipal principal = securityUtils.getCurrentPrincipal();
        boolean isOwner = installation.getOwner().getId().equals(principal.getId());
        boolean isCoordinator = principal.getRole() == Role.COORDINATOR;
        if (!isOwner && !isCoordinator) {
            throw new AccessDeniedException("Only the installation owner or a coordinator can modify it");
        }
    }
}
