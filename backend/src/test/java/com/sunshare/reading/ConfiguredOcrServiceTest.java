package com.sunshare.reading;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;

class ConfiguredOcrServiceTest {

    private final ConfiguredOcrService ocrService = new ConfiguredOcrService(
            new ObjectMapper(),
            "disabled",
            "https://api.openai.com/v1/chat/completions",
            "",
            "gpt-4o-mini",
            10
    );

    @Test
    void extractsStructuredFieldsFromDigitalPdfBillWithoutExternalApi() {
        String pdf = """
                %PDF-1.4
                1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
                2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
                3 0 obj << /Type /Page /Parent 2 0 R /Contents 4 0 R >> endobj
                4 0 obj << /Length 260 >>
                stream
                BT
                (Consumer Name: Asha Rao) Tj
                (Service Connection No: SC-998811) Tj
                (Meter Number: MTR-445566) Tj
                (Billing Period: 2026-05-01 to 2026-05-31) Tj
                (Previous Reading: 1200.5) Tj
                (Current Reading: 1550.5) Tj
                (Units Consumed: 350.0) Tj
                (Import Units: 350.0) Tj
                (Export Units: 120.25) Tj
                ET
                endstream
                endobj
                %%EOF
                """;

        OcrService.BillOcrResult result = ocrService.extractElectricityBill(
                pdf.getBytes(StandardCharsets.US_ASCII), "application/pdf");

        assertThat(result.status()).isEqualTo(VerificationStatus.OCR_COMPLETED);
        assertThat(result.consumerName()).isEqualTo("Asha Rao");
        assertThat(result.serviceConnectionNumber()).isEqualTo("SC-998811");
        assertThat(result.meterNumber()).isEqualTo("MTR-445566");
        assertThat(result.billingPeriod()).isEqualTo("2026-05-01 to 2026-05-31");
        assertThat(result.previousReading()).isEqualByComparingTo(new BigDecimal("1200.5"));
        assertThat(result.currentReading()).isEqualByComparingTo(new BigDecimal("1550.5"));
        assertThat(result.unitsConsumed()).isEqualByComparingTo(new BigDecimal("350.0"));
        assertThat(result.importUnits()).isEqualByComparingTo(new BigDecimal("350.0"));
        assertThat(result.exportUnits()).isEqualByComparingTo(new BigDecimal("120.25"));
    }

    @Test
    void returnsOcrFailedWithoutCrashingWhenExternalOcrIsDisabled() {
        OcrService.MeterOcrResult meterResult = ocrService.extractMeterPhoto(
                new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00}, "image/jpeg");

        assertThat(meterResult.status()).isEqualTo(VerificationStatus.OCR_FAILED);
        assertThat(meterResult.meterNumber()).isNull();
        assertThat(meterResult.displayedReading()).isNull();
        assertThat(meterResult.notes()).contains("not configured");
    }
}
