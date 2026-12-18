package com.sunshare.energy;

import com.sunshare.auth.AuthService;
import com.sunshare.auth.Role;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class EnergyReadingTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AuthService authService;

    @Autowired
    private InstallationService installationService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    void prosumerCanSubmitAndRetrieveEnergyReadingWithSurplus() throws Exception {
        String email = "energy-prosumer@example.com";
        authService.register("Energy Prosumer", email, "Secret@123", Role.PROSUMER);
        String token = authService.login(email, "Secret@123");

        Installation installation = installationService.addInstallation(
                email,
                "Rooftop Solar",
                "Bangalore",
                new BigDecimal("5.50"),
                LocalDate.of(2026, 12, 18)
        );

        String payload = """
                {
                  "installationId": %d,
                  "readingDate": "2026-12-18",
                  "generatedEnergy": 18.750,
                  "consumedEnergy": 6.250
                }
                """.formatted(installation.getId());

        mockMvc.perform(post("/api/energy-readings")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.installationId").value(installation.getId()))
                .andExpect(jsonPath("$.installationName").value("Rooftop Solar"))
                .andExpect(jsonPath("$.readingDate").value("2026-12-18"))
                .andExpect(jsonPath("$.generatedEnergy").value(18.75))
                .andExpect(jsonPath("$.consumedEnergy").value(6.25))
                .andExpect(jsonPath("$.surplusEnergy").value(12.5))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        mockMvc.perform(get("/api/energy-readings")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].installationId").value(installation.getId()))
                .andExpect(jsonPath("$[0].surplusEnergy").value(12.5));
    }

    @Test
    void rejectsNegativeValuesUnauthorizedOwnershipAndNonProsumers() throws Exception {
        String ownerEmail = "owner-energy@example.com";
        authService.register("Owner Prosumer", ownerEmail, "Secret@123", Role.PROSUMER);
        String ownerToken = authService.login(ownerEmail, "Secret@123");

        Installation ownerInstallation = installationService.addInstallation(
                ownerEmail,
                "Owner Solar",
                "Mysore",
                new BigDecimal("4.00"),
                LocalDate.of(2026, 12, 18)
        );

        String negativePayload = """
                {
                  "installationId": %d,
                  "readingDate": "2026-12-18",
                  "generatedEnergy": -5.0,
                  "consumedEnergy": 2.0
                }
                """.formatted(ownerInstallation.getId());

        mockMvc.perform(post("/api/energy-readings")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(negativePayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Generated energy cannot be negative"));

        String otherEmail = "other-prosumer@example.com";
        authService.register("Other Prosumer", otherEmail, "Secret@123", Role.PROSUMER);
        String otherToken = authService.login(otherEmail, "Secret@123");

        String validPayload = """
                {
                  "installationId": %d,
                  "readingDate": "2026-12-18",
                  "generatedEnergy": 10.0,
                  "consumedEnergy": 4.0
                }
                """.formatted(ownerInstallation.getId());

        mockMvc.perform(post("/api/energy-readings")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("You can only submit readings for your own installation"));

        String memberEmail = "member-energy@example.com";
        authService.register("Member User", memberEmail, "Secret@123", Role.MEMBER);
        String memberToken = authService.login(memberEmail, "Secret@123");

        mockMvc.perform(post("/api/energy-readings")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only prosumers can submit energy readings"));
    }
}
