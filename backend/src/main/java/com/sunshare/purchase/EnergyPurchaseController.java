package com.sunshare.purchase;

import com.sunshare.purchase.dto.EnergyPurchaseRequest;
import com.sunshare.purchase.dto.EnergyPurchaseResponse;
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
@RequestMapping("/api/purchases")
public class EnergyPurchaseController {

    private final EnergyPurchaseService energyPurchaseService;

    public EnergyPurchaseController(EnergyPurchaseService energyPurchaseService) {
        this.energyPurchaseService = energyPurchaseService;
    }

    @PostMapping
    public ResponseEntity<EnergyPurchaseResponse> purchaseEnergy(
            @RequestBody EnergyPurchaseRequest request,
            Authentication authentication) {

        EnergyPurchaseResponse response =
                energyPurchaseService.purchaseEnergy(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/my")
    public ResponseEntity<List<EnergyPurchaseResponse>> getMyPurchases(
            Authentication authentication) {

        return ResponseEntity.ok(
                energyPurchaseService.getMyPurchases(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EnergyPurchaseResponse> getPurchaseById(
            @PathVariable Long id,
            Authentication authentication) {

        return ResponseEntity.ok(
                energyPurchaseService.getPurchaseById(authentication.getName(), id));
    }

    @GetMapping
    public ResponseEntity<List<EnergyPurchaseResponse>> getAllPurchases(
            Authentication authentication) {

        return ResponseEntity.ok(
                energyPurchaseService.getAllPurchases(authentication.getName()));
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
                .body(Map.of("message", "Invalid purchase request format"));
    }
}
