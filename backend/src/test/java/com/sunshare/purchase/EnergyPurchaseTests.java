package com.sunshare.purchase;

import com.sunshare.auth.AuthService;
import com.sunshare.auth.Role;
import com.sunshare.energy.EnergyReadingService;
import com.sunshare.energy.dto.EnergyReadingRequest;
import com.sunshare.installation.Installation;
import com.sunshare.installation.InstallationService;
import com.sunshare.listing.EnergyListing;
import com.sunshare.listing.EnergyListing.ListingStatus;
import com.sunshare.listing.EnergyListingRepository;
import com.sunshare.listing.EnergyListingService;
import com.sunshare.listing.dto.EnergyListingRequest;
import com.sunshare.listing.dto.EnergyListingResponse;
import com.sunshare.purchase.dto.EnergyPurchaseRequest;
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
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class EnergyPurchaseTests {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AuthService authService;

    @Autowired
    private InstallationService installationService;

    @Autowired
    private EnergyReadingService energyReadingService;

    @Autowired
    private EnergyListingService energyListingService;

    @Autowired
    private EnergyListingRepository energyListingRepository;

    @Autowired
    private EnergyPurchaseService energyPurchaseService;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    private EnergyListingResponse createListing(String prosumerEmail, String generated, String consumed, String listed) {
        authService.register("Prosumer", prosumerEmail, "Secret@123", Role.PROSUMER);
        Installation installation = installationService.addInstallation(
                prosumerEmail,
                "Solar Array",
                "Bengaluru",
                new BigDecimal("10.00"),
                LocalDate.of(2026, 12, 18)
        );

        EnergyReadingRequest reading = new EnergyReadingRequest();
        reading.setInstallationId(installation.getId());
        reading.setReadingDate(LocalDate.of(2026, 12, 18));
        reading.setGeneratedEnergy(new BigDecimal(generated));
        reading.setConsumedEnergy(new BigDecimal(consumed));
        energyReadingService.submitReading(prosumerEmail, reading);

        EnergyListingRequest listingReq = new EnergyListingRequest();
        listingReq.setInstallationId(installation.getId());
        listingReq.setQuantity(new BigDecimal(listed));
        return energyListingService.publishListing(prosumerEmail, listingReq);
    }

    @Test
    void memberPurchasesEnergyUpdatesListingAndEnforcesAuthorization() throws Exception {
        String prosumerEmail = "purchase-prosumer@example.com";
        EnergyListingResponse listing = createListing(prosumerEmail, "20.000", "5.000", "10.000");
        String prosumerToken = authService.login(prosumerEmail, "Secret@123");

        String buyerEmail = "purchase-buyer@example.com";
        authService.register("Buyer Member", buyerEmail, "Secret@123", Role.MEMBER);
        String buyerToken = authService.login(buyerEmail, "Secret@123");

        String otherMemberEmail = "purchase-other@example.com";
        authService.register("Other Member", otherMemberEmail, "Secret@123", Role.MEMBER);
        String otherMemberToken = authService.login(otherMemberEmail, "Secret@123");

        String coordinatorEmail = "purchase-coord@example.com";
        authService.register("Coordinator", coordinatorEmail, "Secret@123", Role.COORDINATOR);
        String coordinatorToken = authService.login(coordinatorEmail, "Secret@123");

        // Partial purchase (4.000 of 10.000)
        String partialPayload = """
                {
                  "listingId": %d,
                  "quantity": 4.000
                }
                """.formatted(listing.getId());

        MvcResult purchaseResult = mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(partialPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.listingId").value(listing.getId()))
                .andExpect(jsonPath("$.buyerName").value("Buyer Member"))
                .andExpect(jsonPath("$.quantity").value(4.0))
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.purchasedAt").isNotEmpty())
                .andReturn();

        JsonNode purchaseJson = objectMapper.readTree(purchaseResult.getResponse().getContentAsString());
        long purchaseId = purchaseJson.get("id").asLong();

        // Listing should still be AVAILABLE with 6.000 remaining
        mockMvc.perform(get("/api/listings/" + listing.getId())
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableQuantity").value(6.0))
                .andExpect(jsonPath("$.status").value("AVAILABLE"));

        // Purchase remaining 6.000 -> listing transitions to FULLY_ALLOCATED
        String remainingPayload = """
                {
                  "listingId": %d,
                  "quantity": 6.000
                }
                """.formatted(listing.getId());

        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(remainingPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quantity").value(6.0))
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        mockMvc.perform(get("/api/listings/" + listing.getId())
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availableQuantity").value(0.0))
                .andExpect(jsonPath("$.status").value("FULLY_ALLOCATED"));

        // Attempting another purchase from FULLY_ALLOCATED listing fails
        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(partialPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Energy listing is not available for purchase"));

        // Buyer can view own purchases
        mockMvc.perform(get("/api/purchases/my")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(get("/api/purchases/" + purchaseId)
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(purchaseId));

        // Other member and prosumer are forbidden from viewing buyer's purchase or all purchases
        mockMvc.perform(get("/api/purchases/" + purchaseId)
                        .header("Authorization", "Bearer " + otherMemberToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/purchases/" + purchaseId)
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/purchases")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isForbidden());

        // Coordinator can view specific purchase and all purchases
        mockMvc.perform(get("/api/purchases/" + purchaseId)
                        .header("Authorization", "Bearer " + coordinatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(purchaseId));

        mockMvc.perform(get("/api/purchases")
                        .header("Authorization", "Bearer " + coordinatorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("CONFIRMED"));
    }

    @Test
    void rejectsInvalidQuantitiesInsufficientEnergyMissingListingAndProsumerPurchase() throws Exception {
        String prosumerEmail = "purchase-neg-prosumer@example.com";
        EnergyListingResponse listing = createListing(prosumerEmail, "12.000", "2.000", "5.000");
        String prosumerToken = authService.login(prosumerEmail, "Secret@123");

        String buyerEmail = "purchase-neg-buyer@example.com";
        authService.register("Neg Buyer", buyerEmail, "Secret@123", Role.MEMBER);
        String buyerToken = authService.login(buyerEmail, "Secret@123");

        // Zero quantity
        String zeroPayload = """
                {
                  "listingId": %d,
                  "quantity": 0
                }
                """.formatted(listing.getId());
        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(zeroPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Purchase quantity must be greater than zero"));

        // Insufficient energy
        String excessPayload = """
                {
                  "listingId": %d,
                  "quantity": 6.000
                }
                """.formatted(listing.getId());
        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(excessPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Requested quantity exceeds available energy (5.000 kWh)"));

        // Missing listing
        String missingPayload = """
                {
                  "listingId": 999999,
                  "quantity": 1.000
                }
                """;
        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(missingPayload))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Energy listing not found"));

        // Prosumer cannot purchase energy
        String validPayload = """
                {
                  "listingId": %d,
                  "quantity": 1.000
                }
                """.formatted(listing.getId());
        mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only members can purchase energy"));
    }

    @Test
    void concurrentPurchasesDoNotOversellListing() throws Exception {
        EnergyListingResponse listing = createListing(
                "concurrent-prosumer@example.com", "20.000", "5.000", "10.000");

        String buyer1 = "concurrent-buyer1@example.com";
        String buyer2 = "concurrent-buyer2@example.com";
        authService.register("Buyer One", buyer1, "Secret@123", Role.MEMBER);
        authService.register("Buyer Two", buyer2, "Secret@123", Role.MEMBER);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        List<Callable<Boolean>> tasks = List.of(
                () -> attemptPurchase(buyer1, listing.getId(), new BigDecimal("6.000"), ready, start),
                () -> attemptPurchase(buyer2, listing.getId(), new BigDecimal("6.000"), ready, start)
        );

        List<Future<Boolean>> futures = new ArrayList<>();
        for (Callable<Boolean> task : tasks) {
            futures.add(pool.submit(task));
        }
        ready.await();
        start.countDown();

        int successes = 0;
        int failures = 0;
        for (Future<Boolean> f : futures) {
            if (f.get()) {
                successes++;
            } else {
                failures++;
            }
        }
        pool.shutdown();

        assertEquals(1, successes);
        assertEquals(1, failures);

        EnergyListing updated = energyListingRepository.findById(listing.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("4.000").compareTo(updated.getAvailableQuantity()));
        assertEquals(ListingStatus.AVAILABLE, updated.getStatus());
    }

    private boolean attemptPurchase(
            String email,
            Long listingId,
            BigDecimal quantity,
            CountDownLatch ready,
            CountDownLatch start) throws InterruptedException {
        EnergyPurchaseRequest req = new EnergyPurchaseRequest();
        req.setListingId(listingId);
        req.setQuantity(quantity);
        ready.countDown();
        start.await();
        try {
            energyPurchaseService.purchaseEnergy(email, req);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
