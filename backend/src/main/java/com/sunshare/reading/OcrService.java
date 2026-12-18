package com.sunshare.reading;

import java.math.BigDecimal;

/**
 * Abstraction for extracting structured fields from meter photographs and electricity bills.
 * Implementations must handle unreadable or missing fields gracefully without inventing values.
 */
public interface OcrService {

    MeterOcrResult extractMeterPhoto(byte[] fileBytes, String mediaType);

    BillOcrResult extractElectricityBill(byte[] fileBytes, String mediaType);

    record MeterOcrResult(
            VerificationStatus status,
            String meterNumber,
            BigDecimal displayedReading,
            String unit,
            String notes
    ) {
        public static MeterOcrResult failed(String notes) {
            return new MeterOcrResult(VerificationStatus.OCR_FAILED, null, null, null, notes);
        }
    }

    record BillOcrResult(
            VerificationStatus status,
            String consumerName,
            String serviceConnectionNumber,
            String meterNumber,
            String billingPeriod,
            BigDecimal previousReading,
            BigDecimal currentReading,
            BigDecimal unitsConsumed,
            BigDecimal importUnits,
            BigDecimal exportUnits,
            String notes
    ) {
        public static BillOcrResult failed(String notes) {
            return new BillOcrResult(
                    VerificationStatus.OCR_FAILED,
                    null, null, null, null,
                    null, null, null, null, null,
                    notes
            );
        }
    }
}
