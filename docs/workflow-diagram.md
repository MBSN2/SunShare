# SunShare — Workflow Diagrams

Generated from the SunShare project skeleton (`backend` packages, `V1__init.sql` constraints/states, and `frontend` pages/API modules) and functional specification.

---

## 1. End-to-End Platform Workflow

```mermaid
flowchart TD
    Start(["User Visits SunShare"]) --> AuthChoice{"Authenticated?"}
    AuthChoice -- "No" --> LoginOrReg["Login.jsx / Register.jsx -> POST /api/auth/*"]
    LoginOrReg --> JWT["Issue JWT + Role (PROSUMER | MEMBER | COORDINATOR)"]
    AuthChoice -- "Yes" --> RoleRoute{"ProtectedRoute Role Check"}
    JWT --> RoleRoute

    RoleRoute -- "PROSUMER" --> ProsumerDash["Dashboard.jsx / Installations.jsx"]
    ProsumerDash --> RegInst["Register Installation: POST /api/installations"]
    ProsumerDash --> SubmitMode{"Submission Mode"}

    SubmitMode -- "Manual Entry" --> ManualForm["Readings.jsx -> POST /api/installations/{id}/readings"]
    SubmitMode -- "CSV Import" --> CsvUpload["Readings.jsx -> CSV Parse & Preview (commons-csv)"]
    CsvUpload --> ValidateReading

    ManualForm --> ValidateReading{"Validate Values, Period & Duplicate Slot"}
    ValidateReading -- "Invalid (<0 or end < start)" --> Err400["HTTP 400/422 Field Error"]
    ValidateReading -- "Active PENDING/APPROVED exists & not correction" --> Err409["HTTP 409 Conflict"]
    ValidateReading -- "Valid (or Correction with reason)" --> QualityCheck["Run Data Quality Checks (JUMP, MISSING_PERIOD, EXCEEDS_CAPACITY)"]
    QualityCheck --> SavePending["Persist EnergyReading (status=PENDING, pending_slot=1)"]

    RoleRoute -- "COORDINATOR" --> CoordQueue["ReviewQueue.jsx -> GET /api/readings?status=PENDING"]
    SavePending --> CoordQueue
    CoordQueue --> ReviewDecision{"Coordinator Decision: PATCH /api/readings/{id}/review"}

    ReviewDecision -- "APPROVE" --> SupersedeCheck{"Prior APPROVED Reading Exists?"}
    SupersedeCheck -- "Yes" --> MarkSuperseded["Mark Prior Reading SUPERSEDED (approved_slot=NULL)"]
    SupersedeCheck -- "No" --> MarkApproved
    MarkSuperseded --> MarkApproved["Set Reading APPROVED (approved_slot=1, pending_slot=NULL)"]
    MarkApproved --> SaveReview["Insert ReadingReview (decision=APPROVED)"]

    ReviewDecision -- "REJECT" --> MarkRejected["Set Reading REJECTED (pending_slot=NULL)"]
    MarkRejected --> SaveReviewRej["Insert ReadingReview (decision=REJECTED, comment)"]

    SaveReview --> NotifyOwner["Create Notification for Installation Owner"]
    SaveReviewRej --> NotifyOwner

    RoleRoute -- "MEMBER / PROSUMER / COORDINATOR" --> Insights["Dashboard.jsx / InstallationDetail.jsx -> GET /api/insights/*"]
    MarkApproved --> Insights
    Insights --> ApprovedOnly["Aggregate ONLY status=APPROVED Readings (Generation, Consumption, Self-Consumption)"]

    RoleRoute -- "MEMBER / PROSUMER" --> PostIdea["Community.jsx -> POST /api/community-posts (status=PENDING)"]
    PostIdea --> CoordMod["Coordinator Moderates Post (PUBLISHED | REJECTED)"]

    RoleRoute -- "COORDINATOR" --> Reports["Reports.jsx -> GET /api/reports/energy?period=monthly"]
    ApprovedOnly --> Reports
    Reports --> FactorCheck{"Documented EmissionFactor Configured?"}
    FactorCheck -- "Yes" --> CalcEmissions["Include Avoided Emissions with Factor, Source & Period"]
    FactorCheck -- "No" --> OmitEmissions["Report Generation, Participation & Completeness Only"]
```

---

## 2. Reading State Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING : Submitted manually or via CSV (pending_slot=1)
    PENDING --> APPROVED : Coordinator approves (pending_slot=NULL, approved_slot=1)
    PENDING --> REJECTED : Coordinator rejects (pending_slot=NULL)
    APPROVED --> SUPERSEDED : Approved correction replaces prior reading (approved_slot=NULL)
    REJECTED --> [*]
    SUPERSEDED --> [*]
```

---

## 3. Reading Submission, Review & Insights Sequence Diagram

```mermaid
sequenceDiagram
    actor Prosumer
    actor Coordinator
    participant UI as React Frontend (Readings / ReviewQueue / Dashboard)
    participant Sec as Spring Security (JWT Filter)
    participant RC as ReadingController
    participant RS as ReadingService
    participant DB as MySQL (energy_readings, reading_reviews, notifications)
    participant IC as InsightController / InsightService

    Prosumer->>UI: Submit reading or CSV batch
    UI->>Sec: POST /api/installations/{id}/readings (Bearer JWT)
    Sec->>RC: Authorized (Role = PROSUMER, owns installation)
    RC->>RS: validateAndSubmit(installationId, dto)
    RS->>DB: Check uq_reading_pending / uq_reading_approved & quality thresholds
    alt Duplicate or Invalid
        RS-->>RC: Throw conflict / validation error
        RC-->>UI: HTTP 400 / 409 / 422 (GlobalExceptionHandler)
    else Valid Submission
        RS->>DB: INSERT energy_readings (status=PENDING, pending_slot=1, quality_flag)
        RS-->>RC: Created DTO
        RC-->>UI: HTTP 201 Created
    end

    Coordinator->>UI: Open Review Queue
    UI->>Sec: GET /api/readings?status=PENDING&page=0
    Sec->>RC: Authorized (Role = COORDINATOR)
    RC->>DB: Fetch paginated PENDING readings + quality flags
    DB-->>UI: Review queue list

    Coordinator->>UI: Approve or Reject reading with comment
    UI->>Sec: PATCH /api/readings/{id}/review
    Sec->>RC: Authorized (Role = COORDINATOR)
    RC->>RS: reviewReading(id, decision, comment)
    RS->>DB: Update energy_readings (optimistic @Version), supersede prior if correction
    RS->>DB: INSERT reading_reviews (decision, comment, reviewed_at)
    RS->>DB: INSERT notifications (owner user_id, message)
    RS-->>UI: HTTP 200 OK

    Prosumer->>UI: View Community Insights / NotificationBell
    UI->>IC: GET /api/insights/community?from=&to=
    IC->>DB: Aggregate WHERE status = 'APPROVED'
    DB-->>UI: Approved generation, consumption & self-consumption trends
```
