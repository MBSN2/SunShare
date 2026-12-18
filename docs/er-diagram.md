# SunShare — Entity-Relationship (ER) Diagram

Derived directly from `backend/src/main/resources/db/migration/V1__init.sql`.

## ER Diagram

```mermaid
erDiagram
    users ||--o{ installations : "owns (owner_id)"
    users ||--o{ reading_reviews : "reviews (reviewer_id)"
    users ||--o{ community_posts : "authors (author_id)"
    users ||--o{ notifications : "receives (user_id)"

    installations ||--o{ energy_readings : "records (installation_id)"
    energy_readings ||--o| reading_reviews : "reviewed_by (reading_id)"
    energy_readings |o--o{ energy_readings : "supersedes (supersedes_reading_id)"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(100) name "NOT NULL"
        VARCHAR(150) email UK "NOT NULL, UNIQUE"
        VARCHAR(100) password_hash "NOT NULL"
        VARCHAR(20) role "NOT NULL (PROSUMER | MEMBER | COORDINATOR)"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    installations {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT owner_id FK "NOT NULL -> users.id"
        VARCHAR(30) type "NOT NULL (SOLAR | CONSUMPTION_METER)"
        DECIMAL capacity_kw "DECIMAL(10,2), NULL or > 0"
        DATE commissioned_on "NULL"
        VARCHAR(100) area "NOT NULL"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    energy_readings {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT installation_id FK "NOT NULL -> installations.id"
        DATE period_start "NOT NULL"
        DATE period_end "NOT NULL (>= period_start)"
        DECIMAL generation_kwh "DECIMAL(12,3), NOT NULL, >= 0"
        DECIMAL consumption_kwh "DECIMAL(12,3), NOT NULL, >= 0"
        VARCHAR(20) status "NOT NULL (PENDING | APPROVED | REJECTED | SUPERSEDED)"
        VARCHAR(20) source "NOT NULL (MANUAL | CSV)"
        INT approved_slot "1 while APPROVED else NULL (UQ)"
        INT pending_slot "1 while PENDING else NULL (UQ)"
        BIGINT supersedes_reading_id FK "NULL -> energy_readings.id"
        VARCHAR(500) correction_reason "NULL"
        VARCHAR(40) quality_flag "NULL (JUMP | MISSING_PERIOD | EXCEEDS_CAPACITY)"
        VARCHAR(500) quality_note "NULL"
        BIGINT version "NOT NULL DEFAULT 0 (Optimistic Lock)"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    reading_reviews {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT reading_id FK "NOT NULL, UNIQUE -> energy_readings.id"
        BIGINT reviewer_id FK "NOT NULL -> users.id"
        VARCHAR(20) decision "NOT NULL (APPROVED | REJECTED)"
        VARCHAR(500) comment "NULL"
        TIMESTAMP reviewed_at "NOT NULL"
    }

    community_posts {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT author_id FK "NOT NULL -> users.id"
        VARCHAR(150) title "NOT NULL"
        VARCHAR(2000) description "NOT NULL"
        VARCHAR(40) category "NOT NULL"
        VARCHAR(20) status "NOT NULL (PENDING | PUBLISHED | REJECTED)"
        TIMESTAMP created_at "NOT NULL"
        TIMESTAMP updated_at "NOT NULL"
    }

    emission_factors {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(100) region "NOT NULL, UQ(region, effective_from)"
        DECIMAL factor_kg_per_kwh "DECIMAL(8,5), NOT NULL, >= 0"
        VARCHAR(255) source "NOT NULL"
        DATE effective_from "NOT NULL, UQ(region, effective_from)"
        TIMESTAMP created_at "NOT NULL"
    }

    notifications {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "NOT NULL -> users.id"
        VARCHAR(500) message "NOT NULL"
        TIMESTAMP read_at "NULL"
        TIMESTAMP created_at "NOT NULL"
    }
```

## Schema Constraints & Indexes (`V1__init.sql`)

| Table | Unique & Check Constraints | Indexes |
|---|---|---|
| `users` | `UNIQUE(email)` | PK on `id` |
| `installations` | `chk_installation_capacity`: `capacity_kw IS NULL OR capacity_kw > 0` | `idx_installation_owner(owner_id)`, `idx_installation_area_type(area, type)` |
| `energy_readings` | `uq_reading_approved(installation_id, period_start, approved_slot)`<br>`uq_reading_pending(installation_id, period_start, pending_slot)`<br>`chk_reading_values`: `generation_kwh >= 0 AND consumption_kwh >= 0`<br>`chk_reading_period`: `period_end >= period_start` | `idx_reading_status_period(status, period_start)`<br>`idx_reading_installation_period(installation_id, period_start, period_end)` |
| `reading_reviews` | `UNIQUE(reading_id)` | PK on `id` |
| `community_posts` | — | `idx_post_status_category(status, category, created_at)` |
| `emission_factors` | `UNIQUE(region, effective_from)`<br>`chk_emission_factor_nonneg`: `factor_kg_per_kwh >= 0` | `idx_emission_region_effective(region, effective_from)` |
| `notifications` | — | `idx_notification_user_read(user_id, read_at, created_at)` |

> [!TIP]
> The nullable `approved_slot` and `pending_slot` columns let MySQL enforce at most one active `APPROVED` and one `PENDING` reading per `(installation_id, period_start)` while still retaining historical `REJECTED` and `SUPERSEDED` rows for the same period. `emission_factors` is looked up dynamically by `region` (matching `installations.area`) and `effective_from` relative to the reading/reporting period.
