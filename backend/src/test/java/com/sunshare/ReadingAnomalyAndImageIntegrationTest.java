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
class ReadingAnomalyAndImageIntegrationTest {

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
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asText();
    }

    private String registerAndGetToken(String name, String email, String role) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "email", email,
                                "password", "password123"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        long userId = json.get("user").get("id").asLong();
        String token = json.get("token").asText();

        if ("PROSUMER".equals(role)) {
            String adminToken = loginAdminAndGetToken();
            mockMvc.perform(patch("/api/users/" + userId + "/role")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("role", "PROSUMER"))))
                    .andExpect(status().isOk());
        }
        return token;
    }

    private long createSolarInstallation(String token, double capacityKw, String area) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "SOLAR",
                                "capacityKw", capacityKw,
                                "commissionedOn", "2025-01-01",
                                "area", area
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    private byte[] createValidImageBytes(String format) throws IOException {
        BufferedImage img = new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, format, out);
        return out.toByteArray();
    }

    private MockMultipartFile validPng(String partName) throws IOException {
        return new MockMultipartFile(partName, "../../evil-name.png", "image/png", createValidImageBytes("png"));
    }

    private MockMultipartFile validJpg(String partName) throws IOException {
        return new MockMultipartFile(partName, "meter-photo.jpeg", "image/jpeg", createValidImageBytes("jpg"));
    }

    private long submitReadingWithImage(
            String token,
            long installationId,
            String periodStart,
            String periodEnd,
            String gen,
            String cons) throws Exception {
        MvcResult res = mockMvc.perform(multipart("/api/installations/" + installationId + "/readings")
                        .file(validJpg("image"))
                        .file(validPng("bill"))
                        .param("periodStart", periodStart)
                        .param("periodEnd", periodEnd)
                        .param("generationKwh", gen)
                        .param("consumptionKwh", cons)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    void prosumerImageUploadValidationRejectsMissingInvalidAndOversizedFiles() throws Exception {
        String prosumerToken = registerAndGetToken("Img Prosumer", "imgpro@sunshare.local", "PROSUMER");
        long instId = createSolarInstallation(prosumerToken, 5.0, "ImageZone");

        // 1. Valid PNG succeeds and stores as PENDING without leaking filesystem paths
        MvcResult pngRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validJpg("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "400.0")
                        .param("consumptionKwh", "250.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.hasImage").value(true))
                .andExpect(jsonPath("$.imageReference", startsWith("/api/readings/")))
                .andExpect(jsonPath("$.submittedAt").isNotEmpty())
                .andReturn();
        String pngBody = pngRes.getResponse().getContentAsString();
        assertThat(pngBody).doesNotContain("evil-name");
        assertThat(pngBody).doesNotContain("sunshare-test-uploads");

        // Valid JPG also succeeds via /api/readings endpoint with installationId field
        mockMvc.perform(multipart("/api/readings")
                        .file(validJpg("image"))
                        .file(validPng("bill"))
                        .param("installationId", String.valueOf(instId))
                        .param("periodStart", "2026-02-01")
                        .param("periodEnd", "2026-02-28")
                        .param("generationKwh", "380.0")
                        .param("consumptionKwh", "240.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.hasImage").value(true));

        // 2. Submission without required image is rejected (400 Bad Request)
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("bill"))
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "260.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("photograph")));

        // 2b. Submission with meter image but without required electricity bill is rejected (400 Bad Request)
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "260.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("bill")));

        // 3a. Plain text file rejected
        MockMultipartFile textFile = new MockMultipartFile(
                "image", "notes.txt", "text/plain", "not an image".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(textFile)
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "260.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest());

        // 3b. Spoofed .jpg filename and image/jpeg Content-Type with non-image bytes is rejected
        MockMultipartFile spoofedJpg = new MockMultipartFile(
                "image", "meter.jpg", "image/jpeg", "fake-jpeg-payload".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(spoofedJpg)
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "260.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest());

        // 4. Oversized image (> 5 MB) is rejected
        byte[] oversized = new byte[5 * 1024 * 1024 + 64];
        oversized[0] = (byte) 0xFF;
        oversized[1] = (byte) 0xD8;
        oversized[2] = (byte) 0xFF;
        MockMultipartFile oversizedFile = new MockMultipartFile(
                "image", "huge.jpg", "image/jpeg", oversized);
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(oversizedFile)
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "260.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("size")));
    }

    @Test
    void coordinatorQueueImageViewingApprovalRejectionAndSecurityChecks() throws Exception {
        String prosumer1Token = registerAndGetToken("Alice Prosumer", "alicep@sunshare.local", "PROSUMER");
        String prosumer2Token = registerAndGetToken("Bob Prosumer", "bobp@sunshare.local", "PROSUMER");
        String memberToken = registerAndGetToken("Charlie Member", "charliem@sunshare.local", "MEMBER");
        String coordToken = loginAdminAndGetToken();

        long instId = createSolarInstallation(prosumer1Token, 5.0, "ReviewZone");

        // MEMBER cannot submit readings -> 403
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "420.0")
                        .param("consumptionKwh", "210.0")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        // Other PROSUMER cannot submit for Alice's installation -> 403
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPng("bill"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "420.0")
                        .param("consumptionKwh", "210.0")
                        .header("Authorization", "Bearer " + prosumer2Token))
                .andExpect(status().isForbidden());

        long readingId1 = submitReadingWithImage(prosumer1Token, instId, "2026-01-01", "2026-01-31", "420.0", "210.0");
        long readingId2 = submitReadingWithImage(prosumer1Token, instId, "2026-02-01", "2026-02-28", "430.0", "220.0");

        // MEMBER and PROSUMER cannot access coordinator pending queue -> 403
        mockMvc.perform(get("/api/readings/pending")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/readings/pending")
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isForbidden());

        // Coordinator can view pending queue with all required fields
        mockMvc.perform(get("/api/readings/pending")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + readingId1 + ")].ownerName", hasItem("Alice Prosumer")))
                .andExpect(jsonPath("$[?(@.id==" + readingId1 + ")].ownerEmail", hasItem("alicep@sunshare.local")))
                .andExpect(jsonPath("$[?(@.id==" + readingId1 + ")].installationCapacityKw", hasItem(5.0)))
                .andExpect(jsonPath("$[?(@.id==" + readingId1 + ")].imageReference",
                        hasItem("/api/readings/" + readingId1 + "/image")))
                .andExpect(jsonPath("$[?(@.id==" + readingId1 + ")].anomalyDetected", hasItem(false)));

        // Unauthenticated cannot view photograph -> 401
        mockMvc.perform(get("/api/readings/" + readingId1 + "/image"))
                .andExpect(status().isUnauthorized());

        // MEMBER and another PROSUMER cannot download photograph -> 403
        mockMvc.perform(get("/api/readings/" + readingId1 + "/image")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/readings/" + readingId1 + "/image")
                        .header("Authorization", "Bearer " + prosumer2Token))
                .andExpect(status().isForbidden());

        // Coordinator can securely view uploaded photograph
        MvcResult imageRes = mockMvc.perform(get("/api/readings/" + readingId1 + "/image")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("image/jpeg")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        assertThat(imageRes.getResponse().getContentAsByteArray()).isNotEmpty();

        // PROSUMER cannot approve their own reading -> 403
        mockMvc.perform(patch("/api/readings/" + readingId1 + "/review")
                        .header("Authorization", "Bearer " + prosumer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "comment", "Self approval"
                        ))))
                .andExpect(status().isForbidden());

        // MEMBER cannot review reading -> 403
        mockMvc.perform(patch("/api/readings/" + readingId1 + "/review")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isForbidden());

        // Coordinator approves reading 1
        mockMvc.perform(patch("/api/readings/" + readingId1 + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "comment", "Meter photograph checked. Reading accepted."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.reviewComment").value("Meter photograph checked. Reading accepted."));

        // Previous decision cannot be silently overwritten -> 409 Conflict
        mockMvc.perform(patch("/api/readings/" + readingId1 + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "REJECTED",
                                "comment", "Changed mind"
                        ))))
                .andExpect(status().isConflict());

        // Coordinator rejects reading 2 with comment
        mockMvc.perform(patch("/api/readings/" + readingId2 + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "REJECTED",
                                "comment", "Uploaded photograph does not clearly show the meter reading."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"))
                .andExpect(jsonPath("$.reviewComment")
                        .value("Uploaded photograph does not clearly show the meter reading."));

        // Prosumer reading history shows status, photograph reference, review comment, and anomaly fields
        mockMvc.perform(get("/api/readings?mine=true")
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[?(@.id==" + readingId1 + ")].status", hasItem("APPROVED")))
                .andExpect(jsonPath("$.content[?(@.id==" + readingId2 + ")].status", hasItem("REJECTED")))
                .andExpect(jsonPath("$.content[?(@.id==" + readingId2 + ")].reviewComment",
                        hasItem("Uploaded photograph does not clearly show the meter reading.")))
                .andExpect(jsonPath("$.content[?(@.id==" + readingId2 + ")].hasImage", hasItem(true)))
                .andExpect(jsonPath("$.content[?(@.id==" + readingId2 + ")].anomalyDetected", hasItem(false)));
    }

    @Test
    void numericAnomalyDetectionUsesOnlySameInstallationApprovedBaselinesAndNeverAutoRejects() throws Exception {
        String prosumerToken = registerAndGetToken("Anomaly Prosumer", "anompro@sunshare.local", "PROSUMER");
        String otherProsumerToken = registerAndGetToken("Other Prosumer", "otherpro@sunshare.local", "PROSUMER");
        String coordToken = loginAdminAndGetToken();

        long instA = createSolarInstallation(prosumerToken, 5.0, "AnomalyZone");
        long instB = createSolarInstallation(otherProsumerToken, 5.0, "AnomalyZone");

        // Create 3 approved readings on instB with low values (must NOT affect instA)
        for (int m = 1; m <= 3; m++) {
            String start = String.format("2025-0%d-01", m);
            String end = String.format("2025-0%d-28", m);
            long bId = submitReadingWithImage(otherProsumerToken, instB, start, end, "50.0", "40.0");
            mockMvc.perform(patch("/api/readings/" + bId + "/review")
                            .header("Authorization", "Bearer " + coordToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                    .andExpect(status().isOk());
        }

        // Submit and approve 3 consecutive readings on instA (~300 gen, ~200 cons)
        long r1 = submitReadingWithImage(prosumerToken, instA, "2026-01-01", "2026-01-31", "300.0", "200.0");
        long r2 = submitReadingWithImage(prosumerToken, instA, "2026-02-01", "2026-02-28", "280.0", "190.0");
        long r3 = submitReadingWithImage(prosumerToken, instA, "2026-03-01", "2026-03-31", "310.0", "210.0");

        // Before 3 approved readings exist, r1/r2/r3 should NOT trigger historical anomalies even if r4 is rejected
        for (long id : new long[]{r1, r2, r3}) {
            mockMvc.perform(patch("/api/readings/" + id + "/review")
                            .header("Authorization", "Bearer " + coordToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                    .andExpect(status().isOk());
        }

        // Submit a REJECTED reading with huge numbers for April; it must NOT pollute May's baseline
        long rejectedApril = submitReadingWithImage(prosumerToken, instA, "2026-04-01", "2026-04-30", "1700.0", "1500.0");
        mockMvc.perform(patch("/api/readings/" + rejectedApril + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "REJECTED",
                                "comment", "Bad photo"
                        ))))
                .andExpect(status().isOk());

        // Overlapping period with an existing APPROVED reading (2026-03-01..2026-03-31) -> 409 Conflict
        mockMvc.perform(multipart("/api/installations/" + instA + "/readings")
                        .file(validPng("image"))
                        .file(validPng("bill"))
                        .param("periodStart", "2026-03-15")
                        .param("periodEnd", "2026-04-15")
                        .param("generationKwh", "300.0")
                        .param("consumptionKwh", "200.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isConflict());

        // Submit May reading: exceeds capacity (5 * 24 * 31 * 0.5 = 1860), spikes vs gen (~300) and cons (~200),
        // AND has a missing period gap for April (since April was rejected, latest approved is March 31 -> 30-day gap).
        // Must STILL be saved as PENDING (never auto-rejected).
        MvcResult anomalousRes = mockMvc.perform(multipart("/api/installations/" + instA + "/readings")
                        .file(validPng("image"))
                        .file(validPng("bill"))
                        .param("periodStart", "2026-05-01")
                        .param("periodEnd", "2026-05-31")
                        .param("generationKwh", "2400.0")
                        .param("consumptionKwh", "1200.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.anomalyDetected").value(true))
                .andExpect(jsonPath("$.anomalyReasons", hasItem(containsString("CAPACITY_EXCEEDED"))))
                .andExpect(jsonPath("$.anomalyReasons", hasItem(containsString("HISTORICAL_GENERATION_ANOMALY"))))
                .andExpect(jsonPath("$.anomalyReasons", hasItem(containsString("HISTORICAL_CONSUMPTION_ANOMALY"))))
                .andExpect(jsonPath("$.anomalyReasons", hasItem(containsString("MISSING_PERIOD"))))
                .andReturn();
        long anomalousId = objectMapper.readTree(anomalousRes.getResponse().getContentAsString()).get("id").asLong();

        // Insights for instA must ONLY count the 3 approved readings (300+280+310 = 890), NOT pending/rejected
        mockMvc.perform(get("/api/insights/installations/" + instA)
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(3))
                .andExpect(jsonPath("$.totalGenerationKwh").value(890.0))
                .andExpect(jsonPath("$.totalConsumptionKwh").value(600.0));

        // Verify pending queue includes the anomalous reading for manual coordinator review
        mockMvc.perform(get("/api/readings/pending")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + anomalousId + ")].anomalyDetected", hasItem(true)));
    }

    @Test
    void futureDatesAreRejectedInReadingSubmissionAndDashboardRanges() throws Exception {
        String prosumerToken = registerAndGetToken("Future Guard Prosumer", "futurepro@sunshare.local", "PROSUMER");
        String coordToken = loginAdminAndGetToken();
        long instId = createSolarInstallation(prosumerToken, 5.0, "GuardZone");

        String tomorrow = java.time.LocalDate.now().plusDays(1).toString();
        String today = java.time.LocalDate.now().toString();

        // Future periodEnd rejected on manual reading submission
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validJpg("bill"))
                        .param("periodStart", today)
                        .param("periodEnd", tomorrow)
                        .param("generationKwh", "20.0")
                        .param("consumptionKwh", "10.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("future")));

        // Future dates rejected on community insights, installation insights, and reports
        mockMvc.perform(get("/api/insights/community")
                        .param("to", tomorrow)
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("future")));

        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .param("from", tomorrow)
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("future")));

        mockMvc.perform(get("/api/reports/energy")
                        .param("to", tomorrow)
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("future")));
    }
}
