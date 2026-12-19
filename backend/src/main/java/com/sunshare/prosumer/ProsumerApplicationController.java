package com.sunshare.prosumer;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prosumer-applications")
@RequiredArgsConstructor
public class ProsumerApplicationController {

    private final ProsumerApplicationService applicationService;

    @PostMapping
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationResponse> submitApplication(
            @Valid @RequestBody ProsumerApplicationDtos.SubmitProsumerApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applicationService.submitApplication(request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('MEMBER', 'PROSUMER')")
    public ResponseEntity<ProsumerApplicationDtos.MemberApplicationStatusResponse> getMyApplication() {
        return ResponseEntity.ok(applicationService.getMyApplicationStatus());
    }

    @GetMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<ProsumerApplicationDtos.ProsumerApplicationResponse>> listApplications(
            @RequestParam(required = false) ProsumerApplicationStatus status) {
        return ResponseEntity.ok(applicationService.listApplications(status));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationSummaryResponse> getSummary() {
        return ResponseEntity.ok(applicationService.getSummary());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationResponse> getById(
            @PathVariable Long id) {
        return ResponseEntity.ok(applicationService.getApplicationById(id));
    }

    @PatchMapping("/{id}/checklist")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationResponse> updateChecklist(
            @PathVariable Long id,
            @Valid @RequestBody ProsumerApplicationDtos.UpdateChecklistRequest request) {
        return ResponseEntity.ok(applicationService.updateChecklist(id, request));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationResponse> approve(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) ProsumerApplicationDtos.ApproveApplicationRequest request) {
        return ResponseEntity.ok(applicationService.approveApplication(id, request));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<ProsumerApplicationDtos.ProsumerApplicationResponse> reject(
            @PathVariable Long id,
            @Valid @RequestBody ProsumerApplicationDtos.RejectApplicationRequest request) {
        return ResponseEntity.ok(applicationService.rejectApplication(id, request));
    }
}
