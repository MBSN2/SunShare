package com.sunshare.listing;

import com.sunshare.listing.dto.EnergyListingRequest;
import com.sunshare.listing.dto.EnergyListingResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/listings")
public class EnergyListingController {

    private final EnergyListingService energyListingService;

    public EnergyListingController(EnergyListingService energyListingService) {
        this.energyListingService = energyListingService;
    }

    @PostMapping
    public ResponseEntity<EnergyListingResponse> publishListing(
            @RequestBody EnergyListingRequest request,
            Authentication authentication) {

        EnergyListingResponse response =
                energyListingService.publishListing(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<EnergyListingResponse>> getAvailableListings() {
        return ResponseEntity.ok(energyListingService.getAvailableListings());
    }

    @GetMapping("/my")
    public ResponseEntity<List<EnergyListingResponse>> getMyListings(
            Authentication authentication) {

        return ResponseEntity.ok(
                energyListingService.getMyListings(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EnergyListingResponse> getListingById(@PathVariable Long id) {
        return ResponseEntity.ok(energyListingService.getListingById(id));
    }

    @PatchMapping("/{id}/close")
    public ResponseEntity<EnergyListingResponse> closeListing(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                energyListingService.closeListing(authentication.getName(), id));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(NoSuchElementException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
                .body(Map.of("message", ex.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleInvalidJson() {
        return ResponseEntity.badRequest()
                .body(Map.of("message", "Invalid listing request format"));
    }
}
