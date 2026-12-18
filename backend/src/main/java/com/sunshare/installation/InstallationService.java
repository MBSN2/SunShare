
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
    }
}
