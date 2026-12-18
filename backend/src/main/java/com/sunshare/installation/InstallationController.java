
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
    }
}
