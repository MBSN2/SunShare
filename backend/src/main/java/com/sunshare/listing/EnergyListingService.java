package com.sunshare.listing;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.auth.UserRepository;
import com.sunshare.energy.EnergyReading;
import com.sunshare.energy.EnergyReadingRepository;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationRepository;
import com.sunshare.listing.EnergyListing.ListingStatus;
import com.sunshare.listing.dto.EnergyListingRequest;
import com.sunshare.listing.dto.EnergyListingResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class EnergyListingService {

    private final EnergyListingRepository energyListingRepository;
    private final InstallationRepository installationRepository;
    private final EnergyReadingRepository energyReadingRepository;
    private final UserRepository userRepository;

    public EnergyListingService(
            EnergyListingRepository energyListingRepository,
            InstallationRepository installationRepository,
            EnergyReadingRepository energyReadingRepository,
            UserRepository userRepository) {
        this.energyListingRepository = energyListingRepository;
        this.installationRepository = installationRepository;
        this.energyReadingRepository = energyReadingRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EnergyListingResponse publishListing(String email, EnergyListingRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Listing request is required");
        }
        if (request.getInstallationId() == null) {
            throw new IllegalArgumentException("Installation ID is required");
        }
        if (request.getQuantity() == null || request.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Listing quantity must be greater than zero");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.PROSUMER) {
            throw new AccessDeniedException("Only prosumers can publish energy listings");
        }

        Installation installation = installationRepository.findById(request.getInstallationId())
                .orElseThrow(() -> new IllegalArgumentException("Installation not found"));

        if (!installation.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You can only publish listings for your own installation");
        }

        BigDecimal remainingSurplus = calculateRemainingSurplus(installation.getId());
        if (remainingSurplus.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("No surplus energy available to publish for this installation");
        }

        if (request.getQuantity().compareTo(remainingSurplus) > 0) {
            throw new IllegalArgumentException(
                    "Listing quantity exceeds remaining available surplus (" + remainingSurplus + " kWh)");
        }

        EnergyListing listing = new EnergyListing(installation, user, request.getQuantity());
        EnergyListing saved = energyListingRepository.save(listing);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EnergyListingResponse> getAvailableListings() {
        return energyListingRepository.findByStatusWithDetails(ListingStatus.AVAILABLE)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EnergyListingResponse> getMyListings(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return energyListingRepository.findByProsumerIdWithDetails(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EnergyListingResponse getListingById(Long id) {
        EnergyListing listing = energyListingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NoSuchElementException("Energy listing not found"));
        return toResponse(listing);
    }

    @Transactional
    public EnergyListingResponse closeListing(String email, Long id) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        EnergyListing listing = energyListingRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NoSuchElementException("Energy listing not found"));

        if (!listing.getProsumer().getId().equals(user.getId())) {
            throw new AccessDeniedException("You can only manage your own listings");
        }

        listing.setStatus(ListingStatus.CLOSED);
        EnergyListing saved = energyListingRepository.save(listing);
        return toResponse(saved);
    }

    private BigDecimal calculateRemainingSurplus(Long installationId) {
        List<EnergyReading> readings = energyReadingRepository.findByInstallationId(installationId);
        if (readings.isEmpty()) {
            throw new IllegalArgumentException("No energy readings found for this installation");
        }

        BigDecimal totalSurplus = readings.stream()
                .map(EnergyReading::getSurplusEnergy)
                .filter(surplus -> surplus != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (totalSurplus.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }

        List<EnergyListing> existingListings = energyListingRepository.findByInstallationId(installationId);
        BigDecimal committedSurplus = existingListings.stream()
                .map(listing -> listing.getStatus() == ListingStatus.CLOSED
                        ? listing.getListedQuantity().subtract(listing.getAvailableQuantity())
                        : listing.getListedQuantity())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return totalSurplus.subtract(committedSurplus);
    }

    private EnergyListingResponse toResponse(EnergyListing listing) {
        return new EnergyListingResponse(
                listing.getId(),
                listing.getInstallation().getId(),
                listing.getInstallation().getInstallationName(),
                listing.getInstallation().getLocation(),
                listing.getProsumer().getName(),
                listing.getListedQuantity(),
                listing.getAvailableQuantity(),
                listing.getStatus(),
                listing.getCreatedAt()
        );
    }
}
