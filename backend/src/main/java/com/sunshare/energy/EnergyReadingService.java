package com.sunshare.energy;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.auth.UserRepository;
import com.sunshare.energy.dto.EnergyReadingRequest;
import com.sunshare.energy.dto.EnergyReadingResponse;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class EnergyReadingService {

    private final EnergyReadingRepository energyReadingRepository;
    private final InstallationRepository installationRepository;
    private final UserRepository userRepository;

    public EnergyReadingService(
            EnergyReadingRepository energyReadingRepository,
            InstallationRepository installationRepository,
            UserRepository userRepository) {
        this.energyReadingRepository = energyReadingRepository;
        this.installationRepository = installationRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EnergyReadingResponse submitReading(String email, EnergyReadingRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Energy reading request is required");
        }
        if (request.getInstallationId() == null) {
            throw new IllegalArgumentException("Installation ID is required");
        }
        if (request.getReadingDate() == null) {
            throw new IllegalArgumentException("Reading date is required");
        }
        if (request.getGeneratedEnergy() == null) {
            throw new IllegalArgumentException("Generated energy is required");
        }
        if (request.getConsumedEnergy() == null) {
            throw new IllegalArgumentException("Consumed energy is required");
        }
        if (request.getGeneratedEnergy().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Generated energy cannot be negative");
        }
        if (request.getConsumedEnergy().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Consumed energy cannot be negative");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.PROSUMER) {
            throw new IllegalArgumentException("Only prosumers can submit energy readings");
        }

        Installation installation = installationRepository.findById(request.getInstallationId())
                .orElseThrow(() -> new IllegalArgumentException("Installation not found"));

        if (!installation.getUser().getId().equals(user.getId())) {
            throw new IllegalArgumentException("You can only submit readings for your own installation");
        }

        EnergyReading reading = new EnergyReading(
                installation,
                request.getReadingDate(),
                request.getGeneratedEnergy(),
                request.getConsumedEnergy()
        );

        EnergyReading saved = energyReadingRepository.save(reading);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EnergyReadingResponse> getMyReadings(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.PROSUMER) {
            throw new IllegalArgumentException("Only prosumers can view energy readings");
        }

        return energyReadingRepository.findByUserIdWithInstallation(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private EnergyReadingResponse toResponse(EnergyReading reading) {
        return new EnergyReadingResponse(
                reading.getId(),
                reading.getInstallation().getId(),
                reading.getInstallation().getInstallationName(),
                reading.getReadingDate(),
                reading.getGeneratedEnergy(),
                reading.getConsumedEnergy(),
                reading.getSurplusEnergy(),
                reading.getCreatedAt()
        );
    }
}
