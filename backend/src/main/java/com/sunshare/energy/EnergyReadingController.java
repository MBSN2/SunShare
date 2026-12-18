package com.sunshare.energy;

import com.sunshare.energy.dto.EnergyReadingRequest;
import com.sunshare.energy.dto.EnergyReadingResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/energy-readings")
public class EnergyReadingController {

    private final EnergyReadingService energyReadingService;

    public EnergyReadingController(EnergyReadingService energyReadingService) {
        this.energyReadingService = energyReadingService;
    }

    @PostMapping
    public ResponseEntity<?> submitReading(
            @RequestBody EnergyReadingRequest request,
            Authentication authentication) {

        try {
            EnergyReadingResponse response =
                    energyReadingService.submitReading(authentication.getName(), request);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getMyReadings(Authentication authentication) {
        try {
            List<EnergyReadingResponse> readings =
                    energyReadingService.getMyReadings(authentication.getName());
            return ResponseEntity.ok(readings);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleInvalidJson() {
        return ResponseEntity.badRequest()
                .body(Map.of("message", "Invalid energy reading request format"));
    }
}
