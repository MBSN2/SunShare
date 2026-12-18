package com.sunshare.listing;

import com.sunshare.auth.AuthService;
import com.sunshare.auth.Role;
import com.sunshare.energy.EnergyReadingService;
import com.sunshare.energy.dto.EnergyReadingRequest;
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
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class EnergyListingTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AuthService authService;

    @Autowired
    private InstallationService installationService;

    @Autowired
    private EnergyReadingService energyReadingService;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    void prosumerPublishesSurplusWithinLimitAndConsumerViewsListings() throws Exception {
        String prosumerEmail = "listing-prosumer@example.com";
        authService.register("Listing Prosumer", prosumerEmail, "Secret@123", Role.PROSUMER);
        String prosumerToken = authService.login(prosumerEmail, "Secret@123");

        String memberEmail = "listing-member@example.com";
        authService.register("Listing Consumer", memberEmail, "Secret@123", Role.MEMBER);
        String memberToken = authService.login(memberEmail, "Secret@123");

        Installation installation = installationService.addInstallation(
                prosumerEmail,
                "Community Solar",
                "Indiranagar",
                new BigDecimal("6.00"),
                LocalDate.of(2026, 12, 18)
        );

        EnergyReadingRequest readingRequest = new EnergyReadingRequest();
        readingRequest.setInstallationId(installation.getId());
        readingRequest.setReadingDate(LocalDate.of(2026, 12, 18));
        readingRequest.setGeneratedEnergy(new BigDecimal("18.750"));
        readingRequest.setConsumedEnergy(new BigDecimal("6.250"));
        energyReadingService.submitReading(prosumerEmail, readingRequest);

        String publishPayload = """
                {
                  "installationId": %d,
                  "quantity": 8.000
                }
                """.formatted(installation.getId());

        MvcResult createResult = mockMvc.perform(post("/api/listings")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(publishPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.installationId").value(installation.getId()))
                .andExpect(jsonPath("$.installationName").value("Community Solar"))
                .andExpect(jsonPath("$.location").value("Indiranagar"))
                .andExpect(jsonPath("$.prosumerName").value("Listing Prosumer"))
                .andExpect(jsonPath("$.listedQuantity").value(8.0))
                .andExpect(jsonPath("$.availableQuantity").value(8.0))
                .andExpect(jsonPath("$.status").value("AVAILABLE"))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(createResult.getResponse().getContentAsString());
        long listingId = createdJson.get("id").asLong();

        // Attempting to publish more than remaining surplus (12.500 - 8.000 = 4.500) must fail
        String overPublishPayload = """
                {
                  "installationId": %d,
                  "quantity": 5.000
                }
                """.formatted(installation.getId());

        mockMvc.perform(post("/api/listings")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(overPublishPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Listing quantity exceeds remaining available surplus (4.500 kWh)"));

        // Consumer (MEMBER) can view available listings and listing details
        mockMvc.perform(get("/api/listings")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(listingId))
                .andExpect(jsonPath("$[0].status").value("AVAILABLE"));

        mockMvc.perform(get("/api/listings/" + listingId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(listingId))
                .andExpect(jsonPath("$.availableQuantity").value(8.0));

        // Prosumer can view their own listings
        mockMvc.perform(get("/api/listings/my")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(listingId));

        // Another user cannot close the owner's listing
        mockMvc.perform(patch("/api/listings/" + listingId + "/close")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You can only manage your own listings"));

        // Owner closes their listing
        mockMvc.perform(patch("/api/listings/" + listingId + "/close")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }

    @Test
    void rejectsNonProsumerNonPositiveQuantityAndOtherUsersInstallation() throws Exception {
        String ownerEmail = "owner-listing@example.com";
        authService.register("Owner", ownerEmail, "Secret@123", Role.PROSUMER);
        String ownerToken = authService.login(ownerEmail, "Secret@123");

        String otherProsumerEmail = "other-listing@example.com";
        authService.register("Other Prosumer", otherProsumerEmail, "Secret@123", Role.PROSUMER);
        String otherToken = authService.login(otherProsumerEmail, "Secret@123");

        String memberEmail = "consumer-listing@example.com";
        authService.register("Consumer", memberEmail, "Secret@123", Role.MEMBER);
        String memberToken = authService.login(memberEmail, "Secret@123");

        Installation installation = installationService.addInstallation(
                ownerEmail,
                "Owner Rooftop",
                "Whitefield",
                new BigDecimal("5.00"),
                LocalDate.of(2026, 12, 18)
        );

        String zeroPayload = """
                {
                  "installationId": %d,
                  "quantity": 0
                }
                """.formatted(installation.getId());

        mockMvc.perform(post("/api/listings")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(zeroPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Listing quantity must be greater than zero"));

        String validPayload = """
                {
                  "installationId": %d,
                  "quantity": 2.000
                }
                """.formatted(installation.getId());

        mockMvc.perform(post("/api/listings")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only prosumers can publish energy listings"));

        mockMvc.perform(post("/api/listings")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("You can only publish listings for your own installation"));
    }
}
