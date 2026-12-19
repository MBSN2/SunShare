package com.sunshare;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SunShareIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAdminAndGetToken() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "coordinator@sunshare.org",
                                "password", "Admin@123456"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("COORDINATOR"))
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private record RegisteredAccount(long userId, String token) {}

    private RegisteredAccount registerMemberAccount(String name, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", "password123"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("MEMBER"))
                .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return new RegisteredAccount(json.get("user").get("id").asLong(), json.get("token").asText());
    }

    private String registerAndGetToken(String name, String email, String role) throws Exception {
        RegisteredAccount account = registerMemberAccount(name, email);
        if ("COORDINATOR".equals(role)) {
            return loginAdminAndGetToken();
        }
        if ("PROSUMER".equals(role)) {
            String adminToken = loginAdminAndGetToken();
            mockMvc.perform(patch("/api/users/" + account.userId() + "/role")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("role", "PROSUMER"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.role").value("PROSUMER"));
        }
        return account.token();
    }

    private long createInstallation(String token, String type, Double capacityKw, String area) throws Exception {
        Map<String, Object> body = capacityKw != null
                ? Map.of("type", type, "capacityKw", capacityKw, "commissionedOn", "2025-01-15", "area", area)
                : Map.of("type", type, "commissionedOn", "2025-01-15", "area", area);

        MvcResult result = mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.area").value(area))
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asLong();
    }

    private MockMultipartFile createSamplePng(String partName) throws IOException {
        BufferedImage img = new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return new MockMultipartFile(partName, "meter.png", "image/png", out.toByteArray());
    }

    @Test
    void authRegistrationDuplicateLoginAndMeFlow() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        // Self-registration as PROSUMER or COORDINATOR is rejected with 403
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneaky Prosumer",
                                "email", "sneaky@sunshare.local",
                                "password", "password123",
                                "role", "PROSUMER"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneaky Admin",
                                "email", "sneakyadmin@sunshare.local",
                                "password", "password123",
                                "role", "COORDINATOR"
                        ))))
                .andExpect(status().isForbidden());

        // Normal registration always creates MEMBER
        String email = "authflow@sunshare.local";
        RegisteredAccount account = registerMemberAccount("Alice Solar", email);
        String token = account.token();

        // Duplicate email -> 409 Conflict
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Alice Clone",
                                "email", email,
                                "password", "password123"
                        ))))
                .andExpect(status().isConflict());

        // Member cannot list users or self-elevate -> 403 Forbidden
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/users/" + account.userId() + "/role")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "PROSUMER"))))
                .andExpect(status().isForbidden());

        // Seeded coordinator exists from startup and elevates Alice from MEMBER to PROSUMER
        String adminToken = loginAdminAndGetToken();
        mockMvc.perform(get("/api/users?role=MEMBER")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + account.userId() + ")].role", hasItem("MEMBER")));

        mockMvc.perform(patch("/api/users/" + account.userId() + "/role")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("role", "PROSUMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PROSUMER"));

        // Login works and reflects elevated role
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "password123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(email))
                .andExpect(jsonPath("$.user.role").value("PROSUMER"));

        // Existing token immediately reflects elevated PROSUMER role on /me and notifications
        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alice Solar"))
                .andExpect(jsonPath("$.role").value("PROSUMER"));
    }

    @Test
    void readingLifecycleQualityFlagsCorrectionSupersessionAndInsights() throws Exception {
        String prosumerToken = registerAndGetToken("Prosumer One", "prosumer1@sunshare.local", "PROSUMER");
        String memberToken = registerAndGetToken("Member One", "member1@sunshare.local", "MEMBER");
        String coordToken = registerAndGetToken("Coordinator One", "coord1@sunshare.local", "COORDINATOR");

        // Member cannot create installation
        mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "SOLAR",
                                "capacityKw", 5.0,
                                "area", "NorthGrid"
                        ))))
                .andExpect(status().isForbidden());

        // Solar without capacityKw -> 400
        mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "SOLAR",
                                "area", "NorthGrid"
                        ))))
                .andExpect(status().isBadRequest());

        long instId = createInstallation(prosumerToken, "SOLAR", 5.0, "NorthGrid");

        // Submit initial reading (valid, within capacity)
        MvcResult submitRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "450.0")
                        .param("consumptionKwh", "300.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.hasImage").value(true))
                .andExpect(jsonPath("$.anomalyDetected").value(false))
                .andExpect(jsonPath("$.qualityFlag").value(nullValue()))
                .andReturn();
        long reading1Id = objectMapper.readTree(submitRes.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate PENDING submission -> 409 Conflict
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "460.0")
                        .param("consumptionKwh", "300.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isConflict());

        // Insights BEFORE approval must NOT count PENDING reading for this installation
        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(0))
                .andExpect(jsonPath("$.totalGenerationKwh").value(0));

        // Prosumer cannot review own reading -> 403
        mockMvc.perform(patch("/api/readings/" + reading1Id + "/review")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isForbidden());

        // Coordinator approves reading 1
        mockMvc.perform(patch("/api/readings/" + reading1Id + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "comment", "Verified meter screenshot"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.reviewComment").value("Verified meter screenshot"));

        // Owner receives notification
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.items[0].message", containsString("approved")));

        // Insights now include approved reading 1 (450 gen, 300 cons, 300 self)
        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(1))
                .andExpect(jsonPath("$.totalGenerationKwh").value(450.0))
                .andExpect(jsonPath("$.totalSelfConsumptionKwh").value(300.0));

        // Submitting for same APPROVED period WITHOUT correctionReason -> 409 Conflict
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "500.0")
                        .param("consumptionKwh", "320.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isConflict());

        // Submitting correction WITH correctionReason -> PENDING with supersedesReadingId
        MvcResult corrRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "500.0")
                        .param("consumptionKwh", "320.0")
                        .param("correctionReason", "Updated after inverter firmware sync")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.supersedesReadingId").value(reading1Id))
                .andReturn();
        long corrId = objectMapper.readTree(corrRes.getResponse().getContentAsString()).get("id").asLong();

        // Approve correction -> supersedes reading1 and updates insights without double-counting
        mockMvc.perform(patch("/api/readings/" + corrId + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/installations/" + instId + "/readings")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + reading1Id + ")].status", hasItem("SUPERSEDED")))
                .andExpect(jsonPath("$[?(@.id==" + corrId + ")].status", hasItem("APPROVED")));

        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(1))
                .andExpect(jsonPath("$.totalGenerationKwh").value(500.0));

        // Quality flag: EXCEEDS_CAPACITY (5 kW * 12h * 31d = 1860 kWh max; 3000 kWh flags EXCEEDS_CAPACITY)
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "3000.0")
                        .param("consumptionKwh", "250.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.anomalyDetected").value(true))
                .andExpect(jsonPath("$.qualityFlag").value("EXCEEDS_CAPACITY"))
                .andExpect(jsonPath("$.qualityNote", containsString("Gap of 28 day(s)")));
    }

    @Test
    void csvImportAndRejectionWorkflow() throws Exception {
        String prosumerToken = registerAndGetToken("CSV Prosumer", "csvpro@sunshare.local", "PROSUMER");
        String coordToken = registerAndGetToken("CSV Coord", "csvcoord@sunshare.local", "COORDINATOR");
        long instId = createInstallation(prosumerToken, "SOLAR", 10.0, "WestDistrict");

        String csvContent = """
                period_start,period_end,generation_kwh,consumption_kwh
                2026-02-01,2026-02-28,620.5,410.2
                2026-03-01,2026-03-31,-10.0,200.0
                2026-04-01,2026-04-30,710.0,390.0
                """;
        MockMultipartFile file = new MockMultipartFile(
                "file", "readings.csv", "text/csv", csvContent.getBytes(StandardCharsets.UTF_8));

        MvcResult importRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings/import")
                        .file(file)
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.totalRows").value(3))
                .andExpect(jsonPath("$.importedCount").value(2))
                .andExpect(jsonPath("$.failedCount").value(1))
                .andExpect(jsonPath("$.importedReadings[0].source").value("CSV"))
                .andReturn();

        long firstCsvId = objectMapper.readTree(importRes.getResponse().getContentAsString())
                .get("importedReadings").get(0).get("id").asLong();

        // Reject the first CSV reading
        mockMvc.perform(patch("/api/readings/" + firstCsvId + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "REJECTED",
                                "comment", "Meter photo blurred"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void communityModerationAndReportsWithOptionalEmissionFactors() throws Exception {
        String memberToken = registerAndGetToken("Member Two", "member2@sunshare.local", "MEMBER");
        String prosumerToken = registerAndGetToken("Prosumer Two", "prosumer2@sunshare.local", "PROSUMER");
        String coordToken = registerAndGetToken("Coord Two", "coord2@sunshare.local", "COORDINATOR");

        // Community post creation starts PENDING
        MvcResult postRes = mockMvc.perform(post("/api/community-posts")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Weekend Solar Maintenance Workshop",
                                "description", "Sharing inverter cleaning checklist for neighborhood rooftops.",
                                "category", "Maintenance"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        long postId = objectMapper.readTree(postRes.getResponse().getContentAsString()).get("id").asLong();

        // Another non-coordinator user does NOT see PENDING post
        mockMvc.perform(get("/api/community-posts")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + postId + ")]").isEmpty());

        // Coordinator publishes post
        mockMvc.perform(patch("/api/community-posts/" + postId + "/moderate")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "PUBLISHED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        // Now visible to everyone
        mockMvc.perform(get("/api/community-posts")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + postId + ")].status", hasItem("PUBLISHED")));

        // Create & approve reading in SouthZone
        long instId = createInstallation(prosumerToken, "SOLAR", 8.0, "SouthZone");
        MvcResult readingRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(createSamplePng("image"))
                        .file(createSamplePng("bill"))
                        .param("periodStart", "2026-05-01")
                        .param("periodEnd", "2026-05-31")
                        .param("generationKwh", "800.0")
                        .param("consumptionKwh", "500.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andReturn();
        long readingId = objectMapper.readTree(readingRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/readings/" + readingId + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isOk());

        // Report WITHOUT emission factors configured -> emissions omitted (null, emissionsConfigured=false)
        mockMvc.perform(get("/api/reports/energy?period=monthly&from=2026-05-01&to=2026-05-31")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emissionsConfigured").value(false))
                .andExpect(jsonPath("$.totalAvoidedEmissionsKg").value(nullValue()))
                .andExpect(jsonPath("$.totalGenerationKwh").value(800.0));

        // Configure documented emission factor for SouthZone
        mockMvc.perform(post("/api/emission-factors")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "region", "SouthZone",
                                "factorKgPerKwh", 0.425,
                                "source", "National Grid 2026 Residual Mix",
                                "effectiveFrom", "2026-01-01"
                        ))))
                .andExpect(status().isCreated());

        // Report WITH emission factor configured -> avoided emissions = 800 * 0.425 = 340.000
        mockMvc.perform(get("/api/reports/energy?period=monthly&from=2026-05-01&to=2026-05-31")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emissionsConfigured").value(true))
                .andExpect(jsonPath("$.totalAvoidedEmissionsKg").value(340.0))
                .andExpect(jsonPath("$.appliedFactors[0].source").value("National Grid 2026 Residual Mix"));

        // Export CSV report
        MvcResult csvExport = mockMvc.perform(get("/api/reports/energy/export?period=monthly&from=2026-05-01&to=2026-05-31")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("sunshare-energy-report.csv")))
                .andReturn();
        assertThat(csvExport.getResponse().getContentAsString()).contains("avoided_emissions_kg");
        assertThat(csvExport.getResponse().getContentAsString()).contains("2026-05");
    }
}
