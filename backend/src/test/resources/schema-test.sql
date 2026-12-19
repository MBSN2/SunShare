CREATE TABLE IF NOT EXISTS users (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS installations (
    id                        BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id                  BIGINT       NOT NULL,
    type                      VARCHAR(30)  NOT NULL,
    capacity_kw               DECIMAL(10,2),
    commissioned_on           DATE,
    area                      VARCHAR(100) NOT NULL,
    service_connection_number VARCHAR(100),
    meter_number              VARCHAR(100),
    created_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT chk_installation_capacity CHECK (capacity_kw IS NULL OR capacity_kw > 0)
);

CREATE INDEX IF NOT EXISTS idx_installation_owner ON installations (owner_id);
CREATE INDEX IF NOT EXISTS idx_installation_area_type ON installations (area, type);

CREATE TABLE IF NOT EXISTS installation_bills (
    id                        BIGINT AUTO_INCREMENT PRIMARY KEY,
    installation_id           BIGINT       NOT NULL,
    uploaded_by_id            BIGINT       NOT NULL,
    file_path                 VARCHAR(255) NOT NULL,
    original_filename         VARCHAR(255) NOT NULL,
    content_type              VARCHAR(100) NOT NULL,
    file_size_bytes           BIGINT       NOT NULL,
    is_active                 BOOLEAN      NOT NULL DEFAULT TRUE,
    ocr_status                VARCHAR(30)  NOT NULL,
    extracted_consumer_name   VARCHAR(150),
    extracted_consumer_number VARCHAR(100),
    extracted_meter_number    VARCHAR(100),
    extracted_billing_period  VARCHAR(120),
    extracted_prev_reading    DECIMAL(12,3),
    extracted_curr_reading    DECIMAL(12,3),
    extracted_units_consumed  DECIMAL(12,3),
    extracted_import_units    DECIMAL(12,3),
    extracted_export_units    DECIMAL(12,3),
    ocr_raw_notes             VARCHAR(1000),
    uploaded_at               TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    superseded_at             TIMESTAMP    NULL,
    FOREIGN KEY (installation_id) REFERENCES installations(id),
    FOREIGN KEY (uploaded_by_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_installation_bill_active ON installation_bills (installation_id, is_active, uploaded_at);

CREATE TABLE IF NOT EXISTS energy_readings (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    installation_id         BIGINT        NOT NULL,
    period_start            DATE          NOT NULL,
    period_end              DATE          NOT NULL,
    generation_kwh          DECIMAL(12,3) NOT NULL,
    consumption_kwh         DECIMAL(12,3) NOT NULL,
    status                  VARCHAR(20)   NOT NULL,
    source                  VARCHAR(20)   NOT NULL,
    image_path              VARCHAR(255),
    bill_id                 BIGINT,
    submitted_at            TIMESTAMP NULL,
    approved_slot           INT,
    pending_slot            INT,
    supersedes_reading_id   BIGINT,
    correction_reason       VARCHAR(500),
    quality_flag            VARCHAR(40),
    quality_note            VARCHAR(500),
    anomaly_detected        BOOLEAN       NOT NULL DEFAULT FALSE,
    anomaly_reasons         VARCHAR(2000),
    meter_ocr_status        VARCHAR(30),
    extracted_meter_number  VARCHAR(100),
    extracted_meter_reading DECIMAL(12,3),
    extracted_meter_unit    VARCHAR(30),
    meter_ocr_notes         VARCHAR(1000),
    verification_status     VARCHAR(30),
    verification_warnings   VARCHAR(2000),
    version                 BIGINT        NOT NULL DEFAULT 0,
    created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (installation_id) REFERENCES installations(id),
    FOREIGN KEY (bill_id) REFERENCES installation_bills(id),
    FOREIGN KEY (supersedes_reading_id) REFERENCES energy_readings(id),
    CONSTRAINT uq_reading_approved UNIQUE (installation_id, period_start, approved_slot),
    CONSTRAINT uq_reading_pending  UNIQUE (installation_id, period_start, pending_slot),
    CONSTRAINT chk_reading_values  CHECK (generation_kwh >= 0 AND consumption_kwh >= 0),
    CONSTRAINT chk_reading_period  CHECK (period_end >= period_start)
);

CREATE INDEX IF NOT EXISTS idx_reading_status_period ON energy_readings (status, period_start);
CREATE INDEX IF NOT EXISTS idx_reading_installation_period ON energy_readings (installation_id, period_start, period_end);

CREATE TABLE IF NOT EXISTS reading_reviews (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    reading_id  BIGINT      NOT NULL UNIQUE,
    reviewer_id BIGINT      NOT NULL,
    decision    VARCHAR(20) NOT NULL,
    comment     VARCHAR(500),
    reviewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reading_id)  REFERENCES energy_readings(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS community_posts (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    author_id   BIGINT        NOT NULL,
    title       VARCHAR(150)  NOT NULL,
    description VARCHAR(2000) NOT NULL,
    category    VARCHAR(40)   NOT NULL,
    status      VARCHAR(20)   NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_post_status_category ON community_posts (status, category, created_at);

CREATE TABLE IF NOT EXISTS emission_factors (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    region            VARCHAR(100) NOT NULL,
    factor_kg_per_kwh DECIMAL(8,5) NOT NULL,
    source            VARCHAR(255) NOT NULL,
    effective_from    DATE         NOT NULL,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (region, effective_from),
    CONSTRAINT chk_emission_factor_nonneg CHECK (factor_kg_per_kwh >= 0)
);

CREATE INDEX IF NOT EXISTS idx_emission_region_effective ON emission_factors (region, effective_from);

CREATE TABLE IF NOT EXISTS notifications (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT       NOT NULL,
    message    VARCHAR(500) NOT NULL,
    read_at    TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_notification_user_read ON notifications (user_id, read_at, created_at);

CREATE TABLE IF NOT EXISTS prosumer_applications (
    id                            BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id                     BIGINT        NOT NULL,
    solar_capacity                DECIMAL(10,2) NOT NULL,
    installation_address          VARCHAR(255)  NOT NULL,
    service_number                VARCHAR(100)  NOT NULL,
    details_verified              BOOLEAN       NOT NULL DEFAULT FALSE,
    installation_details_verified BOOLEAN       NOT NULL DEFAULT FALSE,
    service_number_verified       BOOLEAN       NOT NULL DEFAULT FALSE,
    status                        VARCHAR(20)   NOT NULL,
    coordinator_remarks           VARCHAR(1000),
    rejection_reason              VARCHAR(1000),
    reviewed_by                   BIGINT,
    submitted_at                  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at                   TIMESTAMP     NULL,
    created_at                    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at                    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (member_id) REFERENCES users(id),
    FOREIGN KEY (reviewed_by) REFERENCES users(id),
    CONSTRAINT chk_prosumer_app_capacity CHECK (solar_capacity > 0)
);

CREATE INDEX IF NOT EXISTS idx_prosumer_app_member_submitted ON prosumer_applications (member_id, submitted_at);
CREATE INDEX IF NOT EXISTS idx_prosumer_app_status_submitted ON prosumer_applications (status, submitted_at);

CREATE TABLE IF NOT EXISTS stored_files (
    file_key     VARCHAR(255) NOT NULL PRIMARY KEY,
    content_type VARCHAR(100) NOT NULL,
    data         LONGBLOB     NOT NULL,
    size_bytes   BIGINT       NOT NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
