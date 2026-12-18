package com.sunshare.purchase;

import com.sunshare.auth.Role;
import com.sunshare.auth.User;
import com.sunshare.auth.UserRepository;
import com.sunshare.listing.EnergyListing;
import com.sunshare.listing.EnergyListing.ListingStatus;
import com.sunshare.listing.EnergyListingRepository;
import com.sunshare.purchase.dto.EnergyPurchaseRequest;
import com.sunshare.purchase.dto.EnergyPurchaseResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class EnergyPurchaseService {

    private final EnergyPurchaseRepository energyPurchaseRepository;
    private final EnergyListingRepository energyListingRepository;
    private final UserRepository userRepository;

    public EnergyPurchaseService(
            EnergyPurchaseRepository energyPurchaseRepository,
            EnergyListingRepository energyListingRepository,
            UserRepository userRepository) {
        this.energyPurchaseRepository = energyPurchaseRepository;
        this.energyListingRepository = energyListingRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EnergyPurchaseResponse purchaseEnergy(String email, EnergyPurchaseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Purchase request is required");
        }
        if (request.getListingId() == null) {
            throw new IllegalArgumentException("Listing ID is required");
        }
        if (request.getQuantity() == null || request.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Purchase quantity must be greater than zero");
        }

        User buyer = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (buyer.getRole() != Role.MEMBER) {
            throw new AccessDeniedException("Only members can purchase energy");
        }

        // Acquire a pessimistic write lock on the listing row to serialize concurrent purchases
        EnergyListing listing = energyListingRepository.findByIdForUpdate(request.getListingId())
                .orElseThrow(() -> new NoSuchElementException("Energy listing not found"));

        if (listing.getProsumer().getId().equals(buyer.getId())) {
            throw new AccessDeniedException("You cannot purchase your own energy listing");
        }

        if (listing.getStatus() != ListingStatus.AVAILABLE) {
            throw new IllegalArgumentException("Energy listing is not available for purchase");
        }

        BigDecimal remaining = listing.getAvailableQuantity().subtract(request.getQuantity());
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Requested quantity exceeds available energy (" + listing.getAvailableQuantity() + " kWh)");
        }

        listing.setAvailableQuantity(remaining);
        if (remaining.compareTo(BigDecimal.ZERO) == 0) {
            listing.setStatus(ListingStatus.FULLY_ALLOCATED);
        }
        energyListingRepository.save(listing);

        EnergyPurchase purchase = new EnergyPurchase(listing, buyer, request.getQuantity());
        EnergyPurchase saved = energyPurchaseRepository.save(purchase);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<EnergyPurchaseResponse> getMyPurchases(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.MEMBER) {
            throw new AccessDeniedException("Only members can view their purchases");
        }

        return energyPurchaseRepository.findByBuyerIdWithDetails(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EnergyPurchaseResponse getPurchaseById(String email, Long id) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        EnergyPurchase purchase = energyPurchaseRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new NoSuchElementException("Energy purchase not found"));

        boolean isBuyer = purchase.getBuyer().getId().equals(user.getId());
        boolean isCoordinator = user.getRole() == Role.COORDINATOR;
        if (!isBuyer && !isCoordinator) {
            throw new AccessDeniedException("You are not authorized to view this purchase");
        }

        return toResponse(purchase);
    }

    @Transactional(readOnly = true)
    public List<EnergyPurchaseResponse> getAllPurchases(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        if (user.getRole() != Role.COORDINATOR) {
            throw new AccessDeniedException("Only coordinators can view all purchases");
        }

        return energyPurchaseRepository.findAllWithDetails()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private EnergyPurchaseResponse toResponse(EnergyPurchase purchase) {
        EnergyListing listing = purchase.getListing();
        return new EnergyPurchaseResponse(
                purchase.getId(),
                listing.getId(),
                listing.getInstallation().getId(),
                listing.getInstallation().getInstallationName(),
                listing.getInstallation().getLocation(),
                listing.getProsumer().getName(),
                purchase.getBuyer().getId(),
                purchase.getBuyer().getName(),
                purchase.getQuantity(),
                purchase.getStatus(),
                purchase.getPurchasedAt()
        );
    }
}
