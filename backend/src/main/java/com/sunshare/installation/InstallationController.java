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
