package com.sunshare.reading;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.InflaterInputStream;

/**
 * Default OCR implementation:
 * 1) Extracts embedded text from digital PDFs locally in pure Java when readable.
 * 2) Delegates image OCR (or unreadable PDFs when supported) to a configurable
 *    OpenAI-compatible multimodal REST endpoint configured via environment variables.
 * 3) Returns OCR_FAILED with null fields when OCR is unconfigured or fails; never invents values.
 */
@Service
public class ConfiguredOcrService implements OcrService {

    private static final int MAX_NOTES_LENGTH = 1000;

    private static final Pattern PDF_TEXT_LITERAL = Pattern.compile("\\(([^()\\\\]*(?:\\\\.[^()\\\\]*)*)\\)\\s*Tj");
    private static final Pattern PDF_TJ_ARRAY = Pattern.compile("\\[(.*?)]\\s*TJ", Pattern.DOTALL);
    private static final Pattern PDF_PAREN_ITEM = Pattern.compile("\\(([^()\\\\]*(?:\\\\.[^()\\\\]*)*)\\)");
    private static final Pattern PDF_STREAM = Pattern.compile("stream\\r?\\n(.*?)\\r?\\nendstream", Pattern.DOTALL);

    private final ObjectMapper objectMapper;
    private final String provider;
    private final String apiUrl;
    private final String apiKey;
    private final String model;
    private final RestClient restClient;

    public ConfiguredOcrService(
            ObjectMapper objectMapper,
            @Value("${app.ocr.provider:disabled}") String provider,
            @Value("${app.ocr.api-url:https://api.openai.com/v1/chat/completions}") String apiUrl,
            @Value("${app.ocr.api-key:}") String apiKey,
            @Value("${app.ocr.model:gpt-4o-mini}") String model,
            @Value("${app.ocr.timeout-seconds:20}") int timeoutSeconds) {
        this.objectMapper = objectMapper;
        this.provider = provider != null ? provider.trim().toLowerCase(Locale.ROOT) : "disabled";
        this.apiUrl = apiUrl;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model;

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        int timeoutMs = (int) Duration.ofSeconds(Math.max(5, timeoutSeconds)).toMillis();
        requestFactory.setConnectTimeout(timeoutMs);
        requestFactory.setReadTimeout(timeoutMs);
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
    }

    @Override
    public MeterOcrResult extractMeterPhoto(byte[] fileBytes, String mediaType) {
        if (fileBytes == null || fileBytes.length == 0) {
            return MeterOcrResult.failed("Empty meter image payload");
        }
        if (!isVisionProviderEnabled()) {
            return MeterOcrResult.failed(
                    "External OCR provider is not configured (set OCR_PROVIDER=openai and OCR_API_KEY).");
        }

        String prompt = """
                Extract visible information from this solar/electricity meter photograph.
                Return ONLY a valid JSON object with these exact keys (use null for any field not clearly readable; do NOT guess or invent values):
                {"meterNumber": string|null, "displayedReading": number|null, "unit": string|null, "notes": string|null}
                """;
        try {
            JsonNode json = callVisionJson(fileBytes, mediaType, prompt);
            String meterNumber = textOrNull(json, "meterNumber");
            BigDecimal reading = decimalOrNull(json, "displayedReading");
            String unit = textOrNull(json, "unit");
            String notes = truncateNotes(textOrNull(json, "notes"));

            if (meterNumber == null && reading == null && unit == null) {
                return new MeterOcrResult(
                        VerificationStatus.OCR_COMPLETED,
                        null, null, null,
                        notes != null ? notes : "OCR completed but no meter fields were clearly readable.");
            }
            return new MeterOcrResult(VerificationStatus.OCR_COMPLETED, meterNumber, reading, unit, notes);
        } catch (Exception ex) {
            return MeterOcrResult.failed(truncateNotes("Meter OCR extraction failed: " + ex.getMessage()));
        }
    }

    @Override
    public BillOcrResult extractElectricityBill(byte[] fileBytes, String mediaType) {
        if (fileBytes == null || fileBytes.length == 0) {
            return BillOcrResult.failed("Empty electricity bill payload");
        }

        if (MediaType.APPLICATION_PDF_VALUE.equalsIgnoreCase(mediaType)) {
            String pdfText = extractReadablePdfText(fileBytes);
            BillOcrResult parsed = parseBillText(pdfText);
            if (parsed != null) {
                return parsed;
            }
            return BillOcrResult.failed(
                    "No machine-readable text found in PDF bill (scanned PDF requires image upload or external OCR).");
        }

        if (!isVisionProviderEnabled()) {
            return BillOcrResult.failed(
                    "External OCR provider is not configured for image bills (set OCR_PROVIDER=openai and OCR_API_KEY).");
        }

        String prompt = """
                Extract visible billing fields from this electricity bill image.
                Return ONLY a valid JSON object with these exact keys (use null for any field not clearly readable; do NOT guess or invent values):
                {"consumerName": string|null, "serviceConnectionNumber": string|null, "meterNumber": string|null, "billingPeriod": string|null, "previousReading": number|null, "currentReading": number|null, "unitsConsumed": number|null, "importUnits": number|null, "exportUnits": number|null, "notes": string|null}
                """;
        try {
            JsonNode json = callVisionJson(fileBytes, mediaType, prompt);
            return new BillOcrResult(
                    VerificationStatus.OCR_COMPLETED,
                    textOrNull(json, "consumerName"),
                    textOrNull(json, "serviceConnectionNumber"),
                    textOrNull(json, "meterNumber"),
                    textOrNull(json, "billingPeriod"),
                    decimalOrNull(json, "previousReading"),
                    decimalOrNull(json, "currentReading"),
                    decimalOrNull(json, "unitsConsumed"),
                    decimalOrNull(json, "importUnits"),
                    decimalOrNull(json, "exportUnits"),
                    truncateNotes(textOrNull(json, "notes"))
            );
        } catch (Exception ex) {
            return BillOcrResult.failed(truncateNotes("Bill OCR extraction failed: " + ex.getMessage()));
        }
    }

    private boolean isVisionProviderEnabled() {
        return ("openai".equals(provider) || "vision".equals(provider)) && !apiKey.isBlank();
    }

    private JsonNode callVisionJson(byte[] imageBytes, String mediaType, String prompt) throws Exception {
        String safeMime = (mediaType != null && !mediaType.isBlank()) ? mediaType : MediaType.IMAGE_JPEG_VALUE;
        String dataUrl = "data:" + safeMime + ";base64," + Base64.getEncoder().encodeToString(imageBytes);

        Map<String, Object> body = Map.of(
                "model", model,
                "temperature", 0,
                "response_format", Map.of("type", "json_object"),
                "messages", List.of(Map.of(
                        "role", "user",
                        "content", List.of(
                                Map.of("type", "text", "text", prompt),
                                Map.of("type", "image_url", "image_url", Map.of("url", dataUrl))
                        )
                ))
        );

        String rawResponse = restClient.post()
                .uri(apiUrl)
                .header("Authorization", "Bearer " + apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        JsonNode root = objectMapper.readTree(rawResponse);
        JsonNode contentNode = root.path("choices").path(0).path("message").path("content");
        if (contentNode.isMissingNode() || contentNode.isNull()) {
            throw new IllegalStateException("Vision API returned no message content");
        }
        String content = contentNode.asText().trim();
        if (content.startsWith("```")) {
            content = content.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "").trim();
        }
        return objectMapper.readTree(content);
    }

    /**
     * Pure-Java extraction of text operators from uncompressed or FlateDecode PDF streams.
     * Gracefully returns empty string for unsupported/scanned PDFs without crashing.
     */
    static String extractReadablePdfText(byte[] pdfBytes) {
        StringBuilder out = new StringBuilder();
        String raw = new String(pdfBytes, StandardCharsets.ISO_8859_1);
        extractTextOperators(raw, out);

        Matcher streamMatcher = PDF_STREAM.matcher(raw);
        while (streamMatcher.find()) {
            byte[] streamBytes = streamMatcher.group(1).getBytes(StandardCharsets.ISO_8859_1);
            try (InflaterInputStream inflater = new InflaterInputStream(new ByteArrayInputStream(streamBytes));
                 ByteArrayOutputStream decompressed = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[2048];
                int read;
                while ((read = inflater.read(buffer)) != -1) {
                    decompressed.write(buffer, 0, read);
                }
                extractTextOperators(decompressed.toString(StandardCharsets.ISO_8859_1), out);
            } catch (Exception ignored) {
                // Not a FlateDecode stream or compressed stream couldn't be inflated; continue safely
            }
        }
        return out.toString();
    }

    private static void extractTextOperators(String content, StringBuilder out) {
        Matcher tjMatcher = PDF_TEXT_LITERAL.matcher(content);
        while (tjMatcher.find()) {
            out.append(unescapePdfString(tjMatcher.group(1))).append('\n');
        }
        Matcher arrayMatcher = PDF_TJ_ARRAY.matcher(content);
        while (arrayMatcher.find()) {
            Matcher itemMatcher = PDF_PAREN_ITEM.matcher(arrayMatcher.group(1));
            while (itemMatcher.find()) {
                out.append(unescapePdfString(itemMatcher.group(1)));
            }
            out.append('\n');
        }
    }

    private static String unescapePdfString(String s) {
        return s.replace("\\(", "(")
                .replace("\\)", ")")
                .replace("\\\\", "\\");
    }

    static BillOcrResult parseBillText(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        String consumerName = findTextField(text, "(?im)(?:Consumer\\s*Name|Customer\\s*Name|Name)\\s*[:\\-]\\s*([A-Za-z0-9 .,'\\-]{2,120})");
        String consumerNo = findTextField(text, "(?im)(?:Consumer\\s*(?:No|Number|#)|Service\\s*Connection\\s*(?:No|Number)|SC\\s*No|Account\\s*No)\\s*[:\\-]\\s*([A-Za-z0-9\\-/]{3,60})");
        String meterNo = findTextField(text, "(?im)(?:Meter\\s*(?:No|Number|Serial)|Meter\\s*ID)\\s*[:\\-]\\s*([A-Za-z0-9\\-/]{3,60})");
        String period = findTextField(text, "(?im)(?:Billing\\s*Period|Bill\\s*Period|Period)\\s*[:\\-]\\s*([A-Za-z0-9 ,/\\-]{4,100})");

        BigDecimal prevReading = findDecimalField(text, "(?im)(?:Previous\\s*(?:Meter\\s*)?Reading|Prev\\s*Reading)\\s*[:\\-]\\s*([0-9]+(?:\\.[0-9]+)?)");
        BigDecimal currReading = findDecimalField(text, "(?im)(?:Current\\s*(?:Meter\\s*)?Reading|Present\\s*Reading|Curr\\s*Reading)\\s*[:\\-]\\s*([0-9]+(?:\\.[0-9]+)?)");
        BigDecimal unitsConsumed = findDecimalField(text, "(?im)(?:Units\\s*Consumed|Total\\s*Units|Billed\\s*Units)\\s*[:\\-]\\s*([0-9]+(?:\\.[0-9]+)?)");
        BigDecimal importUnits = findDecimalField(text, "(?im)(?:Import\\s*Units|Grid\\s*Import)\\s*[:\\-]\\s*([0-9]+(?:\\.[0-9]+)?)");
        BigDecimal exportUnits = findDecimalField(text, "(?im)(?:Export\\s*Units|Grid\\s*Export)\\s*[:\\-]\\s*([0-9]+(?:\\.[0-9]+)?)");

        if (consumerName == null && consumerNo == null && meterNo == null && period == null
                && prevReading == null && currReading == null && unitsConsumed == null
                && importUnits == null && exportUnits == null) {
            return null;
        }

        return new BillOcrResult(
                VerificationStatus.OCR_COMPLETED,
                consumerName,
                consumerNo,
                meterNo,
                period,
                prevReading,
                currReading,
                unitsConsumed,
                importUnits,
                exportUnits,
                "Extracted from PDF text layer"
        );
    }

    private static String findTextField(String text, String regex) {
        Matcher m = Pattern.compile(regex).matcher(text);
        if (m.find()) {
            String value = m.group(1).trim();
            return value.isEmpty() ? null : value;
        }
        return null;
    }

    private static BigDecimal findDecimalField(String text, String regex) {
        String raw = findTextField(text, regex);
        if (raw == null) {
            return null;
        }
        try {
            return new BigDecimal(raw);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String textOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        String val = node.get(field).asText().trim();
        return val.isEmpty() || "null".equalsIgnoreCase(val) || "unavailable".equalsIgnoreCase(val) ? null : val;
    }

    private BigDecimal decimalOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) {
            return null;
        }
        JsonNode val = node.get(field);
        if (val.isNumber()) {
            return val.decimalValue();
        }
        String str = val.asText().trim();
        if (str.isEmpty() || "null".equalsIgnoreCase(str)) {
            return null;
        }
        try {
            return new BigDecimal(str.replace(",", ""));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String truncateNotes(String notes) {
        if (notes == null || notes.isBlank()) {
            return null;
        }
        String clean = notes.trim();
        return clean.length() > MAX_NOTES_LENGTH ? clean.substring(0, MAX_NOTES_LENGTH - 3) + "..." : clean;
    }
}
