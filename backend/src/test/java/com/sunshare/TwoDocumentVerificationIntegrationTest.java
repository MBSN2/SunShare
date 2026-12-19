package com.sunshare;

import com.sunshare.reading.OcrService;
import com.sunshare.reading.VerificationStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TwoDocumentVerificationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private OcrService ocrService;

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

    private MockMultipartFile validPng(String partName) throws IOException {
        BufferedImage img = new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "png", out);
        return new MockMultipartFile(partName, "meter.png", "image/png", out.toByteArray());
    }

    private MockMultipartFile validPdfBill(String partName, String filename) {
        String pdf = "%PDF-1.4\n1 0 obj << >> endobj\n%%EOF\n";
        return new MockMultipartFile(partName, filename, "application/pdf", pdf.getBytes(StandardCharsets.US_ASCII));
    }

    @Test
    void billUploadHistoryReplacementValidationAndAccessControl() throws Exception {
        String prosumer1Token = registerAndGetToken("Bill Owner", "billowner@sunshare.local", "PROSUMER");
        String prosumer2Token = registerAndGetToken("Other Prosumer", "billother@sunshare.local", "PROSUMER");
        String memberToken = registerAndGetToken("Bill Member", "billmember@sunshare.local", "MEMBER");
        String coordToken = loginAdminAndGetToken();

        when(ocrService.extractElectricityBill(any(), anyString())).thenReturn(new OcrService.BillOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "Bill Owner",
                "SC-1001",
                "MTR-1001",
                "2026-01-01 to 2026-01-31",
                new BigDecimal("1000.000"),
                new BigDecimal("1250.000"),
                new BigDecimal("250.000"),
                new BigDecimal("250.000"),
                new BigDecimal("90.000"),
                "Extracted bill"
        ));

        // 1. Register installation with valid PDF bill
        MvcResult createRes = mockMvc.perform(multipart("/api/installations")
                        .file(validPdfBill("bill", "jan-bill.pdf"))
                        .param("type", "SOLAR")
                        .param("capacityKw", "6.0")
                        .param("commissionedOn", "2025-01-01")
                        .param("area", "EastGrid")
                        .param("serviceConnectionNumber", "SC-1001")
                        .param("meterNumber", "MTR-1001")
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasActiveBill").value(true))
                .andExpect(jsonPath("$.activeBill.extractedConsumerNumber").value("SC-1001"))
                .andExpect(jsonPath("$.activeBill.extractedMeterNumber").value("MTR-1001"))
                .andExpect(jsonPath("$.activeBill.active").value(true))
                .andReturn();
        long instId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Reject invalid bill extension/MIME and oversized bill
        MockMultipartFile badExtBill = new MockMultipartFile(
                "bill", "bill.txt", "text/plain", "%PDF-1.4 fake".getBytes(StandardCharsets.US_ASCII));
        mockMvc.perform(multipart("/api/installations/" + instId + "/bill")
                        .file(badExtBill)
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isBadRequest());

        byte[] hugePdf = new byte[5 * 1024 * 1024 + 64];
        System.arraycopy("%PDF-1.4".getBytes(StandardCharsets.US_ASCII), 0, hugePdf, 0, 8);
        MockMultipartFile oversizedBill = new MockMultipartFile(
                "bill", "huge.pdf", "application/pdf", hugePdf);
        mockMvc.perform(multipart("/api/installations/" + instId + "/bill")
                        .file(oversizedBill)
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isBadRequest());

        // 3. Replace bill with PNG image -> preserves previous bill in history!
        mockMvc.perform(multipart("/api/installations/" + instId + "/bill")
                        .file(validPng("bill"))
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.contentType").value("image/png"));

        mockMvc.perform(get("/api/installations/" + instId + "/bills")
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].active").value(true))
                .andExpect(jsonPath("$[1].active").value(false));

        // 4. Access control: MEMBER and other PROSUMER cannot access bill info, history, or file -> 403
        mockMvc.perform(get("/api/installations/" + instId + "/bill")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/installations/" + instId + "/bill/file")
                        .header("Authorization", "Bearer " + prosumer2Token))
                .andExpect(status().isForbidden());
        mockMvc.perform(multipart("/api/installations/" + instId + "/bill")
                        .file(validPdfBill("bill", "hijack.pdf"))
                        .header("Authorization", "Bearer " + prosumer2Token))
                .andExpect(status().isForbidden());

        // Unauthenticated -> 401
        mockMvc.perform(get("/api/installations/" + instId + "/bill/file"))
                .andExpect(status().isUnauthorized());

        // Owner and Coordinator CAN download bill file
        MvcResult ownerFile = mockMvc.perform(get("/api/installations/" + instId + "/bill/file")
                        .header("Authorization", "Bearer " + prosumer1Token))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("image/png")))
                .andReturn();
        assertThat(ownerFile.getResponse().getContentAsByteArray()).isNotEmpty();

        mockMvc.perform(get("/api/installations/" + instId + "/bill/file")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", containsString("image/png")));
    }

    @Test
    void twoDocumentVerificationMatchedMismatchedMissingFieldsAndOcrFailure() throws Exception {
        String prosumerToken = registerAndGetToken("Verify Prosumer", "verifypro@sunshare.local", "PROSUMER");
        String memberToken = registerAndGetToken("Verify Member", "verifymem@sunshare.local", "MEMBER");
        String coordToken = loginAdminAndGetToken();

        when(ocrService.extractElectricityBill(any(), anyString())).thenReturn(new OcrService.BillOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "Verify Prosumer",
                "SC-777",
                "MTR-777",
                "2026-01-01 to 2026-01-31",
                new BigDecimal("100.000"),
                new BigDecimal("250.000"),
                new BigDecimal("150.000"),
                new BigDecimal("150.000"),
                new BigDecimal("300.000"),
                "Parsed bill"
        ));

        MvcResult instRes = mockMvc.perform(multipart("/api/installations")
                        .file(validPdfBill("bill", "verify-bill.pdf"))
                        .param("type", "SOLAR")
                        .param("capacityKw", "5.0")
                        .param("commissionedOn", "2025-01-01")
                        .param("area", "VerifyZone")
                        .param("serviceConnectionNumber", "SC-777")
                        .param("meterNumber", "MTR-777")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andReturn();
        long instId = objectMapper.readTree(instRes.getResponse().getContentAsString()).get("id").asLong();

        // Omitting mandatory electricity bill on reading submission must be rejected even if installation has a prior bill
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "450.0")
                        .param("consumptionKwh", "200.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsStringIgnoringCase("bill")));

        // A. MATCHED meter number and reading
        when(ocrService.extractMeterPhoto(any(), anyString())).thenReturn(new OcrService.MeterOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "MTR-777",
                new BigDecimal("450.000"),
                "kWh",
                "Clear display"
        ));
        MvcResult matchedRes = mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPdfBill("bill", "verify-bill-jan.pdf"))
                        .param("periodStart", "2026-01-01")
                        .param("periodEnd", "2026-01-31")
                        .param("generationKwh", "450.0")
                        .param("consumptionKwh", "200.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.verificationStatus").value("MATCHED"))
                .andExpect(jsonPath("$.meterOcr.meterNumber").value("MTR-777"))
                .andExpect(jsonPath("$.billOcr.extractedConsumerNumber").value("SC-777"))
                .andExpect(jsonPath("$.electricityBillReference", containsString("/api/installations/" + instId + "/bills/")))
                .andReturn();
        long matchedReadingId = objectMapper.readTree(matchedRes.getResponse().getContentAsString()).get("id").asLong();

        // B. MISMATCHED meter number + capacity anomaly -> must STILL save as PENDING, never auto-reject
        when(ocrService.extractMeterPhoto(any(), anyString())).thenReturn(new OcrService.MeterOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "MTR-999-WRONG",
                new BigDecimal("2500.000"),
                "kWh",
                "Different meter"
        ));
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPdfBill("bill", "verify-bill-feb.pdf"))
                        .param("periodStart", "2026-02-01")
                        .param("periodEnd", "2026-02-28")
                        .param("generationKwh", "2500.0")
                        .param("consumptionKwh", "210.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.verificationStatus").value("MISMATCH"))
                .andExpect(jsonPath("$.anomalyDetected").value(true))
                .andExpect(jsonPath("$.verificationWarnings", hasItem(containsString("METER_NUMBER_MISMATCH"))))
                .andExpect(jsonPath("$.verificationWarnings", hasItem(containsString("CAPACITY_EXCEEDED"))));

        // C. Missing OCR fields -> INSUFFICIENT_DATA with missing-field warnings, still PENDING
        when(ocrService.extractMeterPhoto(any(), anyString())).thenReturn(new OcrService.MeterOcrResult(
                VerificationStatus.OCR_COMPLETED,
                null,
                null,
                null,
                "Blurry meter label"
        ));
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPdfBill("bill", "verify-bill-mar.pdf"))
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "420.0")
                        .param("consumptionKwh", "190.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.verificationStatus").value("INSUFFICIENT_DATA"))
                .andExpect(jsonPath("$.verificationWarnings", hasItem(containsString("MISSING_METER_OCR_FIELD"))));

        // D. OCR failure / exception -> gracefully saves PENDING with OCR_FAILED
        when(ocrService.extractMeterPhoto(any(), anyString()))
                .thenThrow(new RuntimeException("Simulated OCR timeout"));
        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPdfBill("bill", "verify-bill-apr.pdf"))
                        .param("periodStart", "2026-04-01")
                        .param("periodEnd", "2026-04-30")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "180.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.meterOcr.status").value("OCR_FAILED"))
                .andExpect(jsonPath("$.verificationStatus").value("OCR_FAILED"))
                .andExpect(jsonPath("$.verificationWarnings", hasItem(containsString("METER_OCR_UNAVAILABLE"))));

        // Pending queue returns full verification context for coordinator
        mockMvc.perform(get("/api/readings/pending")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id==" + matchedReadingId + ")].verificationStatus", hasItem("MATCHED")))
                .andExpect(jsonPath("$[?(@.id==" + matchedReadingId + ")].electricityBillReference", not(empty())));

        // Before coordinator approval, installation insights total = 0
        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(0));

        // Coordinator approves matchedReadingId -> insights now include 450 kWh
        mockMvc.perform(patch("/api/readings/" + matchedReadingId + "/review")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "comment", "Meter photo and electricity bill verified."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/insights/installations/" + instId)
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedReadingsCount").value(1))
                .andExpect(jsonPath("$.totalGenerationKwh").value(450.0));
    }

    @Test
    void installationWithoutBillThenBillUploadedDuringReadingSubmission() throws Exception {
        String prosumerToken = registerAndGetToken("LateBill Prosumer", "latebill@sunshare.local", "PROSUMER");

        // 1. Register installation via JSON without an electricity bill
        MvcResult instRes = mockMvc.perform(post("/api/installations")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "SOLAR",
                                "capacityKw", 6.0,
                                "commissionedOn", "2025-03-01",
                                "area", "LateBillZone",
                                "serviceConnectionNumber", "SC-888",
                                "meterNumber", "MTR-888"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasActiveBill").value(false))
                .andReturn();
        long instId = objectMapper.readTree(instRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Submit reading with BOTH meter photo and electricity bill
        when(ocrService.extractElectricityBill(any(), anyString())).thenReturn(new OcrService.BillOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "LateBill Prosumer",
                "SC-888",
                "MTR-888",
                "2026-03-01 to 2026-03-31",
                new BigDecimal("120.000"),
                new BigDecimal("300.000"),
                new BigDecimal("180.000"),
                new BigDecimal("180.000"),
                new BigDecimal("320.000"),
                "Parsed bill during reading submission"
        ));
        when(ocrService.extractMeterPhoto(any(), anyString())).thenReturn(new OcrService.MeterOcrResult(
                VerificationStatus.OCR_COMPLETED,
                "MTR-888",
                new BigDecimal("410.000"),
                "kWh",
                "Clear meter display"
        ));

        mockMvc.perform(multipart("/api/installations/" + instId + "/readings")
                        .file(validPng("image"))
                        .file(validPdfBill("bill", "late-bill.pdf"))
                        .param("periodStart", "2026-03-01")
                        .param("periodEnd", "2026-03-31")
                        .param("generationKwh", "410.0")
                        .param("consumptionKwh", "180.0")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.hasImage").value(true))
                .andExpect(jsonPath("$.verificationStatus").value("MATCHED"))
                .andExpect(jsonPath("$.electricityBillReference", containsString("/api/installations/" + instId + "/bills/")))
                .andExpect(jsonPath("$.billOcr.extractedConsumerNumber").value("SC-888"));

        // 3. Active bill is now persisted on the installation
        mockMvc.perform(get("/api/installations/" + instId + "/bill")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalFilename").value("late-bill.pdf"))
                .andExpect(jsonPath("$.active").value(true));
    }
}
