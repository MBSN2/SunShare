package com.sunshare.installation;

import com.sunshare.auth.AuthService;
import com.sunshare.auth.Role;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class InstallationTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AuthService authService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    void prosumerCanRegisterAndRetrieveInstallationWithBigDecimalCapacity() throws Exception {
        String email = "prosumer-install@example.com";
        authService.register("Solar Prosumer", email, "Secret@123", Role.PROSUMER);
        String token = authService.login(email, "Secret@123");

        String payload = """
                {
                  "installationName": "My Solar Plant",
                  "location": "Bangalore",
                  "capacity": "5.5",
                  "installationDate": "2026-12-18"
                }
                """;

        mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Installation registered successfully"))
                .andExpect(jsonPath("$.installationId").isNumber());

        mockMvc.perform(get("/api/installations")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].installationName").value("My Solar Plant"))
                .andExpect(jsonPath("$[0].location").value("Bangalore"))
                .andExpect(jsonPath("$[0].capacity").value(5.5))
                .andExpect(jsonPath("$[0].installationDate").value("2026-12-18"))
                .andExpect(jsonPath("$[0].user").doesNotExist());
    }

    @Test
    void rejectsNonPositiveCapacityAndNonProsumerRole() throws Exception {
        String prosumerEmail = "prosumer-invalid@example.com";
        authService.register("Solar Prosumer 2", prosumerEmail, "Secret@123", Role.PROSUMER);
        String prosumerToken = authService.login(prosumerEmail, "Secret@123");

        String zeroCapacityPayload = """
                {
                  "installationName": "My Solar Plant",
                  "location": "Bangalore",
                  "capacity": "0",
                  "installationDate": "2026-12-18"
                }
                """;

        mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(zeroCapacityPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Capacity must be greater than zero"));

        String memberEmail = "member-install@example.com";
        authService.register("Consumer Member", memberEmail, "Secret@123", Role.MEMBER);
        String memberToken = authService.login(memberEmail, "Secret@123");

        String validPayload = """
                {
                  "installationName": "My Solar Plant",
                  "location": "Bangalore",
                  "capacity": "5.5",
                  "installationDate": "2026-12-18"
                }
                """;

        mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only prosumers can register installations"));
    }
}
