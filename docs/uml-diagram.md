# SunShare — UML Diagrams

Generated from the project skeleton (`backend/src/main/java/com/sunshare/**`, `backend/src/main/resources/db/migration/V1__init.sql`, and `frontend/src/**`) and the SunShare specification.

> [!NOTE]
> Entities and services marked with `<<planned>>` (`ReadingReview`, `EmissionFactor`, and report generation components) are defined in `V1__init.sql` and the frontend API/pages (`frontend/src/api/reports.js`, `frontend/src/pages/Reports.jsx`), while their Java files are not yet scaffolded under `com.sunshare`.

---

## 1. Backend Domain & Layered Class Diagram

```mermaid
classDiagram
    direction TB

    class Role {
        <<enumeration>>
        PROSUMER
        MEMBER
        COORDINATOR
    }

    class InstallationType {
        <<enumeration>>
        SOLAR
        CONSUMPTION_METER
    }

    class ReadingStatus {
        <<enumeration>>
        PENDING
        APPROVED
        REJECTED
        SUPERSEDED
    }

    class ReadingSource {
        <<enumeration>>
        MANUAL
        CSV
    }

    class ReviewDecision {
        <<enumeration>>
        APPROVED
        REJECTED
    }

    class PostStatus {
        <<enumeration>>
        PENDING
        PUBLISHED
        REJECTED
    }

    class User {
        -Long id
        -String name
        -String email
        -String passwordHash
        -Role role
        -Instant createdAt
        -Instant updatedAt
    }

    class Installation {
        -Long id
        -User owner
        -InstallationType type
        -BigDecimal capacityKw
        -LocalDate commissionedOn
        -String area
        -Instant createdAt
        -Instant updatedAt
    }

    class EnergyReading {
        -Long id
        -Installation installation
        -LocalDate periodStart
        -LocalDate periodEnd
        -BigDecimal generationKwh
        -BigDecimal consumptionKwh
        -ReadingStatus status
        -ReadingSource source
        -Integer approvedSlot
        -Integer pendingSlot
        -EnergyReading supersedesReading
        -String correctionReason
        -String qualityFlag
        -String qualityNote
        -Long version
        -Instant createdAt
        -Instant updatedAt
    }

    class ReadingReview {
        <<planned>>
        -Long id
        -EnergyReading reading
        -User reviewer
        -ReviewDecision decision
        -String comment
        -Instant reviewedAt
    }

    class CommunityPost {
        -Long id
        -User author
        -String title
        -String description
        -String category
        -PostStatus status
        -Instant createdAt
        -Instant updatedAt
    }

    class EmissionFactor {
        <<planned>>
        -Long id
        -String region
        -BigDecimal factorKgPerKwh
        -String source
        -LocalDate effectiveFrom
        -Instant createdAt
    }

    class Notification {
        -Long id
        -User user
        -String message
        -Instant readAt
        -Instant createdAt
    }

    User "1" --> "0..*" Installation : owns
    Installation "1" --> "0..*" EnergyReading : records
    EnergyReading "0..*" --> "0..1" EnergyReading : supersedes
    EnergyReading "1" --> "0..1" ReadingReview : reviewed by
    User "1" --> "0..*" ReadingReview : reviews
    User "1" --> "0..*" CommunityPost : authors
    User "1" --> "0..*" Notification : receives

    User ..> Role
    Installation ..> InstallationType
    EnergyReading ..> ReadingStatus
    EnergyReading ..> ReadingSource
    ReadingReview ..> ReviewDecision
    CommunityPost ..> PostStatus
```

---

## 2. Backend Package & Service Architecture Diagram

```mermaid
classDiagram
    direction LR

    class GlobalExceptionHandler {
        <<com.sunshare.common>>
        +handleValidation(ex) ResponseEntity
        +handleConflict(ex) ResponseEntity
        +handleNotFound(ex) ResponseEntity
        +handleAccessDenied(ex) ResponseEntity
    }

    class AuthController {
        <<com.sunshare.auth>>
        +register(request)
        +login(request)
    }
    class AuthService {
        <<com.sunshare.auth>>
    }
    class UserRepository {
        <<interface>>
    }

    class InstallationController {
        <<com.sunshare.installation>>
        +createInstallation(request)
        +listInstallations()
        +getInstallation(id)
    }
    class InstallationService {
        <<com.sunshare.installation>>
    }
    class InstallationRepository {
        <<interface>>
    }

    class ReadingController {
        <<com.sunshare.reading>>
        +submitReading(installationId, request)
        +importCsv(installationId, file)
        +getReviewQueue(status, page)
        +reviewReading(id, decision)
    }
    class ReadingService {
        <<com.sunshare.reading>>
    }
    class ReadingRepository {
        <<interface>>
    }

    class InsightController {
        <<com.sunshare.insight>>
        +getCommunityInsights(from, to)
        +getInstallationInsights(id)
    }
    class InsightService {
        <<com.sunshare.insight>>
    }

    class CommunityController {
        <<com.sunshare.community>>
        +createPost(request)
        +listPosts(status, category)
        +moderatePost(id, status)
    }
    class CommunityService {
        <<com.sunshare.community>>
    }
    class CommunityRepository {
        <<interface>>
    }

    class NotificationController {
        <<com.sunshare.notification>>
        +listNotifications()
        +markAsRead(id)
    }
    class NotificationService {
        <<com.sunshare.notification>>
    }
    class NotificationRepository {
        <<interface>>
    }

    AuthController --> AuthService
    AuthService --> UserRepository

    InstallationController --> InstallationService
    InstallationService --> InstallationRepository

    ReadingController --> ReadingService
    ReadingService --> ReadingRepository
    ReadingService --> InstallationRepository
    ReadingService --> NotificationService

    InsightController --> InsightService
    InsightService --> ReadingRepository
    InsightService --> InstallationRepository

    CommunityController --> CommunityService
    CommunityService --> CommunityRepository
    CommunityService --> NotificationService

    NotificationController --> NotificationService
    NotificationService --> NotificationRepository

    GlobalExceptionHandler ..> AuthController
    GlobalExceptionHandler ..> InstallationController
    GlobalExceptionHandler ..> ReadingController
    GlobalExceptionHandler ..> InsightController
    GlobalExceptionHandler ..> CommunityController
    GlobalExceptionHandler ..> NotificationController
```

---

## 3. Full-Stack Component Diagram (Skeleton Alignment)

```mermaid
flowchart LR
    subgraph FE["Frontend (React 19 + Vite + MUI + Recharts)"]
        Pages["Pages: Login, Register, Dashboard, Installations, InstallationDetail, Readings, ReviewQueue, Community, Reports"]
        AuthCtx["AuthContext & ProtectedRoute"]
        Components["Components: Layout, Navbar, NotificationBell, DataTable, StatusChip"]
        ApiClients["Axios API Clients: client.js, auth.js, installations.js, readings.js, insights.js, community.js, notifications.js, reports.js"]
        Pages --> AuthCtx
        Pages --> Components
        Pages --> ApiClients
    end

    subgraph BE["Backend (Spring Boot 4.2 / Java 17)"]
        Security["Spring Security + JWT (jjwt)"]
        Controllers["REST Controllers (auth, installation, reading, insight, community, notification)"]
        Services["Service Layer + Bean Validation + Commons CSV"]
        ExHandler["GlobalExceptionHandler"]
        Repos["Spring Data JPA / Hibernate Repositories"]
        Flyway["Flyway Migrations (V1__init.sql)"]
        Security --> Controllers
        Controllers --> Services
        Controllers -.-> ExHandler
        Services --> Repos
    end

    subgraph DB["Persistence"]
        MySQL[("MySQL Relational Schema")]
    end

    ApiClients -->|"HTTPS / REST + Bearer JWT"| Security
    Repos --> MySQL
    Flyway -->|"Schema Versioning"| MySQL
```
