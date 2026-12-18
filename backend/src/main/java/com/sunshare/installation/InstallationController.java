
package com.sunshare.installation;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;

@RestController
@RequestMapping("/api/installations")
package com.sunshare.installation;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/installations")
@RequiredArgsConstructor
public class InstallationController {

    private final InstallationService installationService;

    public InstallationController(
            InstallationService installationService) {
        this.installationService = installationService;
    }

    @PostMapping
    public ResponseEntity<?> addInstallation(
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        try {
            String capacityValue = request.get("capacity");
            if (capacityValue == null || capacityValue.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Capacity is required"));
            }

            String dateValue = request.get("installationDate");
            if (dateValue == null || dateValue.isBlank()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Installation date is required"));
            }

            BigDecimal capacity = new BigDecimal(capacityValue.trim());
            LocalDate installationDate = LocalDate.parse(dateValue.trim());

            Installation installation =
                    installationService.addInstallation(
                            authentication.getName(),
                            request.get("installationName"),
                            request.get("location"),
                            capacity,
                            installationDate
                    );

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of(
                            "message", "Installation registered successfully",
                            "installationId", installation.getId()
                    ));

        } catch (NumberFormatException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid capacity value"));
        } catch (DateTimeParseException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message",
                            "Invalid installation date format. Use YYYY-MM-DD"));
        } catch (IllegalArgumentException | NullPointerException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage() != null
                            ? e.getMessage()
                            : "Invalid installation details"));
        }
    }

    @GetMapping
    public ResponseEntity<?> getMyInstallations(
            Authentication authentication) {

        return ResponseEntity.ok(
                installationService.getMyInstallations(
                        authentication.getName())
        );
    @PostMapping
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.InstallationResponse> createInstallation(
            @Valid @RequestBody InstallationDtos.CreateInstallationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(installationService.createInstallation(request));
    }

    @GetMapping
    public ResponseEntity<List<InstallationDtos.InstallationResponse>> listInstallations(
            @RequestParam(defaultValue = "false") boolean mine,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) InstallationType type) {
        return ResponseEntity.ok(installationService.listInstallations(mine, area, type));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstallationDtos.InstallationResponse> getInstallation(@PathVariable Long id) {
        return ResponseEntity.ok(installationService.getInstallation(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<InstallationDtos.InstallationResponse> updateInstallation(
            @PathVariable Long id,
            @Valid @RequestBody InstallationDtos.UpdateInstallationRequest request) {
        return ResponseEntity.ok(installationService.updateInstallation(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('PROSUMER', 'COORDINATOR')")
    public ResponseEntity<Void> deleteInstallation(@PathVariable Long id) {
        installationService.deleteInstallation(id);
        return ResponseEntity.noContent().build();
    }
}
