# SunShare — Community Renewable Energy Exchange

SunShare is an educational information and coordination prototype based on the supplied five-page project brief. It centralizes renewable installation profiles, member-submitted period readings, coordinator approval, approved-only community indicators, initiative posts and CSV reporting. It is **not** a utility meter, electricity marketplace, grid-dispatch tool or legally binding energy-allocation system.

## Technology

- Backend: Java 17, Spring Boot 4.2.0, Spring MVC, Spring Security, JWT, Bean Validation, Spring Data JPA / Hibernate, Springdoc OpenAPI, Apache Commons CSV and Flyway dependencies.
- Database: MySQL (the backend also includes H2 for tests).
- Frontend: React 19, Vite 6, React Router 8, Axios, Material UI (MUI) and Recharts.
- OCR: configurable provider integration; disabled by default unless `OCR_PROVIDER` and `OCR_API_KEY` are configured.

## Repository layout

```text
backend/       Spring Boot REST API, tests, migration and uploaded documents
frontend/      React web application (Vite)
docs/          ERD, UML and workflow diagrams
README.md      Project setup and implementation guide
```

The current repository archive does not contain the previously referenced `database/`, `postman/`, Docker Compose or Nginx deployment files. The database migration is under `backend/src/main/resources/db/migration/`.

## Prerequisites

- JDK 17 or newer
- Maven 3.9+
- Node.js 20+ and npm
- MySQL 8+


## Deployment note

The supplied repository archive does not include a `compose.yaml` / `docker-compose.yml`, Dockerfiles, Nginx configuration or `.env.docker.example`. Therefore, the Docker deployment instructions from earlier project documentation are not applicable to this source snapshot. Run the backend and frontend separately using the local setup below.

## 1. Database

Create the MySQL database and user before starting the backend. The repository contains a versioned SQL migration at `backend/src/main/resources/db/migration/V1__init.sql`. However, `spring.flyway.enabled` is currently `false` in `application.yml`, while Hibernate is configured with `ddl-auto: validate`; the migration is therefore not automatically applied by the current default configuration. Apply the migration to an empty database yourself, or deliberately enable/configure Flyway before startup. Do not expect Hibernate to create or update the schema.

The configured default local connection is `jdbc:mysql://localhost:3306/SunShareDB`, user `root`, with a development password supplied in `application.yml`. Override it with `DB_URL`, `DB_USER` and `DB_PASSWORD`.

## 2. Backend

```bash
cd backend
export DB_URL='jdbc:mysql://localhost:3306/SunShareDB?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
export DB_USER='root'
export DB_PASSWORD='your-local-password'
export JWT_SECRET='replace-with-a-random-secret-of-at-least-32-bytes'
export CORS_ALLOWED_ORIGINS='http://localhost:5173'
# Configure these for OCR-backed extraction; OCR is disabled by default.
export OCR_PROVIDER='openai'
export OCR_API_KEY='your-provider-api-key'
mvn spring-boot:run
```

API: `http://localhost:8080/api`  
Swagger UI: `http://localhost:8080/swagger-ui.html`

## 3. Register and authenticate

Public registration intentionally permits only `MEMBER` and `PROSUMER` roles. The role field may be `PROSUMER` or `MEMBER`; all other values become `MEMBER` so a visitor cannot self-assign coordinator privileges.

```http
POST /api/auth/register
Content-Type: application/json
{"name":"Asha Rao","email":"asha@example.com","password":"SunShare123!","role":"PROSUMER"}

POST /api/auth/login
Content-Type: application/json
{"email":"asha@example.com","password":"SunShare123!"}
```

Copy the returned `token` and use `Authorization: Bearer <token>` for protected calls.

### Initial coordinator account

`AdminBootstrap` creates an initial coordinator account on application startup only when no coordinator exists and the configured email is not already registered. Configure `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the application. The current development defaults are `Cooperative Coordinator`, `coordinator@sunshare.org` and `Admin@123456`; replace the default password immediately and never use it in a public deployment. Once a coordinator already exists, this bootstrap does not create another one.

## 4. Frontend

```bash
cd frontend
npm install
# Optional: export VITE_API_BASE_URL=http://localhost:8080/api
npm run dev
```

Open `http://localhost:5173`. Create an account from the Register link, then sign in. Prosumer-only installation creation and reading submission require a `PROSUMER` account. The review queue and CSV report require a `COORDINATOR` account.

## Main workflows implemented

1. Register/login using BCrypt password hashing and signed JWT access tokens.
2. Prosumer registers an installation, including installation type, capacity, commissioning date, area, and optional service-connection/meter identifiers.
3. Prosumer can upload an electricity bill for an installation; the file is stored and bill history is retained.
4. Prosumer submits a period reading and may attach a meter photograph; the backend stores an uploaded image and runs configured OCR when a supported photo is supplied.
5. Verification compares OCR-extracted meter identifiers/readings with the installation's electricity-bill data. It records `MATCHED`, `MISMATCH`, `INSUFFICIENT_DATA`, or OCR status plus warnings; OCR is disabled by default unless configured.
6. Rule-based anomaly screening checks capacity plausibility and historical-reading deviations, and stores quality flags/reasons with the reading.
7. Coordinator reviews pending readings and approves/rejects them; the decision and a member notification are stored.
8. Community insight aggregates generation and consumption from **approved readings only**.
9. Members submit opportunity posts; posts remain pending until a coordinator publishes/rejects them.
10. Coordinator views energy reports and exports approved readings to CSV.
11. Coordinator manages users/roles and dated regional emission factors; impact reporting calculates disclosed estimates where a matching factor exists.
12. Prosumer can import CSV readings directly. Each valid row is created as a pending reading and invalid rows are returned with row-level errors; this is an import, not a preview-only operation.

## Backend implementation guide (Spring Boot)

The backend is the application’s trusted layer. React sends requests to the REST API; the backend authenticates the caller, checks the caller’s role and record ownership, validates input, applies the workflow rules, and persists data through Spring Data JPA. The browser must never connect directly to MySQL or contain the JWT signing secret.

### Backend source structure (IDE package order)

The backend source tree is organized by business feature. The order below follows the actual Java package layout in the supplied source archive.

```text
backend/
├── .idea/
├── .mvn/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/sunshare/
│   │   │       │
│   │   │       ├── auth/                  # Registration, login, users, roles and admin bootstrap
│   │   │       │   ├── AdminBootstrap
│   │   │       │   ├── AuthController
│   │   │       │   ├── AuthDtos
│   │   │       │   ├── AuthService
│   │   │       │   ├── Role
│   │   │       │   ├── User
│   │   │       │   ├── UserController
│   │   │       │   └── UserRepository
│   │   │       │
│   │   │       ├── common/                # API errors and global exception handling
│   │   │       │   ├── ApiError
│   │   │       │   ├── BadRequestException
│   │   │       │   ├── ConflictException
│   │   │       │   ├── GlobalExceptionHandler
│   │   │       │   └── ResourceNotFoundException
│   │   │       │
│   │   │       ├── community/             # Community posts and moderation
│   │   │       │   ├── CommunityController
│   │   │       │   ├── CommunityDtos
│   │   │       │   ├── CommunityPost
│   │   │       │   ├── CommunityRepository
│   │   │       │   ├── CommunityService
│   │   │       │   └── PostStatus
│   │   │       │
│   │   │       ├── insight/               # Community and installation insights
│   │   │       │   ├── InsightController
│   │   │       │   ├── InsightDtos
│   │   │       │   └── InsightService
│   │   │       │
│   │   │       ├── installation/          # Solar installations and electricity-bill documents
│   │   │       │   ├── Installation
│   │   │       │   ├── InstallationBill
│   │   │       │   ├── InstallationBillRepository
│   │   │       │   ├── InstallationController
│   │   │       │   ├── InstallationDtos
│   │   │       │   ├── InstallationRepository
│   │   │       │   ├── InstallationService
│   │   │       │   └── InstallationType
│   │   │       │
│   │   │       ├── notification/          # In-app notifications
│   │   │       │   ├── Notification
│   │   │       │   ├── NotificationController
│   │   │       │   ├── NotificationDtos
│   │   │       │   ├── NotificationRepository
│   │   │       │   └── NotificationService
│   │   │       │
│   │   │       ├── reading/               # Energy readings, CSV import, OCR, image storage and anomaly checks
│   │   │       │   ├── AnomalyDetectionService
│   │   │       │   ├── ConfiguredOcrService
│   │   │       │   ├── EnergyReading
│   │   │       │   ├── OcrService
│   │   │       │   ├── QualityFlag
│   │   │       │   ├── ReadingController
│   │   │       │   ├── ReadingDtos
│   │   │       │   ├── ReadingImageStorageService
│   │   │       │   ├── ReadingRepository
│   │   │       │   ├── ReadingReview
│   │   │       │   ├── ReadingReviewRepository
│   │   │       │   ├── ReadingService
│   │   │       │   ├── ReadingSource
│   │   │       │   ├── ReadingStatus
│   │   │       │   ├── ReviewDecision
│   │   │       │   └── VerificationStatus
│   │   │       │
│   │   │       ├── report/                # Energy reports, exports and emission factors
│   │   │       │   ├── EmissionFactor
│   │   │       │   ├── EmissionFactorRepository
│   │   │       │   ├── ReportController
│   │   │       │   ├── ReportDtos
│   │   │       │   └── ReportService
│   │   │       │
│   │   │       ├── security/              # JWT authentication and security configuration
│   │   │       │   ├── CustomUserDetailsService
│   │   │       │   ├── JwtAuthenticationFilter
│   │   │       │   ├── JwtService
│   │   │       │   ├── SecurityConfig
│   │   │       │   ├── SecurityUtils
│   │   │       │   └── UserPrincipal
│   │   │       │
│   │   │       └── BackendApplication.java # Main Spring Boot application
│   │   │
│   │   └── resources/
│   │       ├── db.migration/              # Database migration scripts
│   │       └── application.yml            # Application and database configuration
│   │
│   └── test/                              # Backend unit and integration tests
│
├── target/                                # Maven build output
├── uploads/                               # Uploaded document and image storage
├── .env.example                           # Example environment variables
├── .gitattributes
├── .gitignore
├── mvnw                                   # Maven wrapper for Linux/macOS
├── mvnw.cmd                               # Maven wrapper for Windows
└── pom.xml                                # Maven dependencies and project configuration
```

**Note:** `target/` is Maven build output, not source code. It is generated by `mvn package` or `mvn test` and should normally be excluded from Git. The `reading/` package contains OCR, image-storage, verification and anomaly-detection services; `installation/` contains bill upload/history; and `report/` contains energy-report and emission-factor functionality. Runtime uploads are stored under the configured upload directories.

### Package responsibilities

| Package | Responsibility | Typical contents |
|---|---|---|
| `auth` | Registration, login, account identity and role definitions | Controllers, service, request DTOs, `User`, `UserRepository`, `Role` |
| `common` | Shared API error handling | `GlobalExceptionHandler` |
| `community` | Community initiative posts and moderation | Controller, entity, repository and service |
| `report` | Energy reports, CSV exports, emissions factors and impact estimates | `ReportController`, `ReportService`, `EmissionFactor` |
| `insight` | Community and installation analytics | `InsightController`, `InsightService` |
| `installation` | Renewable installation registration and ownership | Entity, controller, repository and service |
| `notification` | In-app notifications and read state | Entity, controller, repository and service |
| `reading` | Generation/consumption reading submission, validation and review workflow | Entity, controller, repository and service |
| `security` | Loading authenticated users and validating JWT bearer tokens | `CustomUserDetailsService`, `JwtAuthenticationFilter`, `JwtService` |

### Recommended implementation flow

1. `auth` registers users and authenticates login requests.
2. `security` loads the user, validates JWTs and establishes the authenticated identity; `SecurityConfig` connects the security filter chain and endpoint permissions.
3. `installation` lets a prosumer register and manage installations owned by that account.
4. `reading` accepts multipart meter-photo submissions and CSV imports, validates dates/quantities/duplicates, performs OCR-backed document verification when configured, runs anomaly checks and applies the pending-review workflow.
5. `notification` informs members when relevant workflow events occur.
6. `community` manages member initiatives and coordinator moderation.
7. `insight` aggregates approved readings for community and installation views.
8. `report` manages dated, sourced emission factors and generates energy/impact reports.
9. `common` returns consistent API errors when validation, authorization or business rules fail.

Keep controllers focused on HTTP input/output, services responsible for business rules and transaction boundaries, repositories responsible for database access, and entities responsible for persisted domain state. Request DTOs should contain only client-writable fields; derive owner IDs, roles and workflow statuses on the server.

### Backend responsibilities and request lifecycle

1. **HTTP request:** React/Axios sends JSON or multipart form data to `/api/...`.
2. **Authentication:** `JwtAuthenticationFilter` reads `Authorization: Bearer <token>`, validates the signature/expiry through `JwtService`, and establishes the authenticated principal.
3. **Authorization:** Spring Security and `@PreAuthorize` restrict coordinator/prosumer operations. The controller also checks record ownership for installation and reading resources.
4. **Validation:** Jakarta Bean Validation checks required values, email format, minimum password length and non-negative decimal readings. Additional business checks return appropriate conflict or semantic-validation responses.
5. **Persistence:** Repository interfaces use Hibernate/JPA to read and write MySQL entities.
6. **Response:** Controllers return JSON, CSV or a structured error response. Notifications and review records are persisted for relevant workflow events.

### Authentication and roles

- `POST /api/auth/register` creates a member or prosumer account. Passwords are encoded with BCrypt; the submitted role cannot be used to create a coordinator account.
- `POST /api/auth/login` checks the BCrypt password and returns a signed JWT plus the account name and role.
- Send the returned token as `Authorization: Bearer <token>` on protected API requests.
- The three application roles are `MEMBER`, `PROSUMER` and `COORDINATOR`.
- An initial coordinator is provisioned by `AdminBootstrap` using `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`; configure secure values before first startup.

Example registration:

```bash
curl -i -X POST http://localhost:8080/api/auth/register \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Asha Rao","email":"asha@example.com","password":"SunShare123!","role":"PROSUMER"}'
```

Example login:

```bash
curl -s -X POST http://localhost:8080/api/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"asha@example.com","password":"SunShare123!"}'
```

Use the `token` value from the login response in the `Authorization` header for subsequent requests. Do not paste real passwords or production secrets into source control or screenshots.

### Core backend business rules

| Area | Server-side rule | Expected behavior |
|---|---|---|
| Installation | Prosumer creates an installation for their own account | Owner is derived from the JWT principal, not accepted from the request body |
| Reading period | End date cannot precede start date | Invalid period is rejected |
| Reading values | Generation and consumption must be non-negative | Bean Validation rejects negative values |
| Duplicate reading | Same installation and period cannot be submitted twice unless a valid superseding relationship is supplied | Conflict response; use the superseding-reading flow for a previously approved period |
| Capacity plausibility | Solar generation is compared with `capacity kW × 24 × period days × 0.5` by default | Above-threshold generation is flagged for coordinator review |
| Review | Only pending readings can be approved/rejected | Coordinator decision is recorded; owner is notified |
| Community totals | Only `APPROVED` readings are aggregated | Pending/rejected readings are excluded |
| Superseding reading | A new submission may identify the reading it supersedes | On approval, the prior approved reading becomes `SUPERSEDED` |
| CSV import | File must contain the four required columns (`period_start`, `period_end`, `generation_kwh`, `consumption_kwh`) | Valid rows are saved as pending readings; invalid rows are returned with row-level errors |
| Emissions | A matching region/effective factor is required | Estimate includes factor and source disclosure |

### Main data model

- **AppUser:** account identity, email, BCrypt password hash and role.
- **Installation:** owner, installation type, rated capacity in kW, commissioning date, area/region label and optional service-connection/meter identifiers.
- **InstallationBill:** uploaded electricity-bill document, upload history and OCR-extracted bill fields/status.
- **EnergyReading:** installation, start/end dates, generation and consumption in kWh, source/status, meter-image reference, OCR verification results, anomaly flags/reasons and timestamps.
- **ReadingReview:** coordinator, decision, comment and review timestamp.
- **QualityFlag / VerificationStatus:** anomaly categories and OCR/document-verification states associated with a reading.
- **CommunityPost:** member initiative or opportunity post and moderation status.
- **EmissionFactor:** region, kg CO₂ per kWh, source and effective date.
- **Notification:** recipient, message and read timestamp.

The versioned SQL migration is `backend/src/main/resources/db/migration/V1__init.sql`; JPA entities are organized under `backend/src/main/java/com/sunshare/`. The current `application.yml` disables Flyway and sets Hibernate `ddl-auto: validate`, so the migration must be applied/configured separately before the application can validate an empty database.

#### Meter-photo and electricity-bill verification

Reading submission accepts multipart form data, including the period dates, generation/consumption values and an optional meter photograph (`image`, `photo` or `file` part). Installation creation can also accept an electricity bill, and an existing installation can receive a new bill upload. Bill history and the stored bill files can be retrieved through the installation bill endpoints.

`ConfiguredOcrService` is the default OCR implementation. It is disabled by default (`OCR_PROVIDER=disabled`). When configured with `OCR_PROVIDER=openai` and `OCR_API_KEY`, it sends supported images to the configured OCR provider. It also attempts text extraction from machine-readable PDF bills; scanned PDFs may require OCR/image processing. The application does not invent OCR values when extraction fails. Verification status and warnings are persisted with reading records and surfaced to the coordinator for review.

### Anomaly detection

`AnomalyDetectionService` evaluates capacity plausibility and historical readings. Defaults are a capacity plausibility factor of `0.5`, a six-reading historical window, at least three comparable readings, a high-deviation multiplier of `2.5`, a low-deviation ratio of `0.25`, and a minimum baseline of `10 kWh`. These values can be changed using the `ANOMALY_*` environment variables documented in `application.yml`. Anomaly flags are decision-support warnings and do not independently prove fraud or meter failure.

## Backend configuration reference

The Spring configuration reads values from environment variables. Typical local values are:

| Variable | Purpose | Example for local development |
|---|---|---|
| `DB_URL` | JDBC connection URL | `jdbc:mysql://localhost:3306/SunShareDB?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | Set your own local password |
| `JWT_SECRET` | Secret used to sign JWTs | Random secret of at least 32 bytes |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origin(s) | `http://localhost:5173` |
| `ADMIN_NAME` | Initial coordinator display name | `Cooperative Coordinator` |
| `ADMIN_EMAIL` | Initial coordinator email | `coordinator@sunshare.org` |
| `ADMIN_PASSWORD` | Initial coordinator password | Set a unique secret before first startup |
| `OCR_PROVIDER` | OCR provider (`disabled` by default; `openai` supported by the configured adapter) | `disabled` |
| `OCR_API_KEY` | API key for configured OCR provider | Set only when OCR is enabled |
| `OCR_API_URL` / `OCR_MODEL` | OCR endpoint and model | Defaults are in `application.yml` |
| `READING_IMAGES_DIR` / `INSTALLATION_BILLS_DIR` | Local document storage directories | `./uploads/reading-images`, `./uploads/installation-bills` |
| `MAX_IMAGE_SIZE_BYTES` / `MAX_BILL_SIZE_BYTES` | Upload size limits | 5 MiB / 10 MiB |
| `ANOMALY_*` | Capacity and historical anomaly thresholds | Defaults are in `application.yml` |

Never use the sample values as production credentials. Generate a unique JWT secret and use a secret manager or deployment environment variables for real deployments.

### Backend commands and diagnostics

From the repository root:

```bash
cd backend
./mvnw clean test               # compile and run backend tests
./mvnw spring-boot:run          # start the API on the configured server port
./mvnw clean package            # create the executable JAR
```

Useful local endpoints:

- API base: `http://localhost:8080/api`
- OpenAPI description: `http://localhost:8080/v3/api-docs`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`

If startup fails, check that MySQL is running, the database credentials match, the database is reachable, and `JWT_SECRET` is configured. If a protected endpoint returns `401`, sign in again and send the bearer token. A `403` generally means the token is valid but the account role or record ownership does not permit the operation. A `409` indicates a conflicting state such as a duplicate period or a reading that is no longer pending.

### API error semantics

The intended HTTP semantics are: `400` malformed or field-invalid request; `401` missing/invalid authentication; `403` authenticated but not permitted; `404` record not found; `409` duplicate/conflicting workflow state; and `422` a syntactically valid request that violates a business rule. Inspect the JSON response body for the error message and field details. Exact response shape can vary by exception path and should be standardized further before production.

## API summary

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| POST / GET | `/api/installations` | Prosumer create; authenticated list |
| GET / PUT / DELETE | `/api/installations/{id}` | Owner / coordinator (delete/update) |
| POST | `/api/installations/{id}/readings` or `/api/readings` (multipart; the latter includes `installationId`) | Prosumer owner / coordinator |
| GET | `/api/readings?status=&installationId=&mine=&page=0&size=20` | Authenticated; coordinator can query across owners |
| GET | `/api/readings/pending` | Coordinator |
| PATCH | `/api/readings/{id}/review` | Coordinator |
| GET | `/api/readings/{id}/image` | Owner / coordinator |
| GET | `/api/insights/community?from=YYYY-MM-DD&to=YYYY-MM-DD` | Authenticated member |
| GET | `/api/insights/installations/{id}` | Owner / coordinator |
| POST / GET | `/api/community-posts` | Authenticated submit; published list |
| PATCH | `/api/community-posts/{id}/moderate?status=PUBLISHED` | Coordinator |
| GET | `/api/reports/energy?period=monthly&from=&to=` | Coordinator, JSON |
| GET | `/api/reports/energy/export?period=monthly&from=&to=` | Coordinator, CSV download |
| GET | `/api/users` | Coordinator |
| PATCH | `/api/users/{id}/role` | Coordinator |
| GET | `/api/notifications` | Authenticated user |
| PATCH | `/api/notifications/{id}/read` and `/api/notifications/read-all` | Authenticated user |
| POST | `/api/installations/{id}/readings/import` | Prosumer owner / coordinator; multipart `file` |
| POST | `/api/installations/{id}/bill` | Owner / coordinator; multipart bill upload |
| GET | `/api/installations/{id}/bill` and `/api/installations/{id}/bills` | Owner / coordinator |
| GET | `/api/installations/{id}/bill/file` and `/api/installations/{id}/bills/{billId}/file` | Owner / coordinator; bill download |
| POST / GET / DELETE | `/api/emission-factors` and `/api/emission-factors/{id}` | Coordinator create/delete; authenticated list |
| GET | `/api/reports/impact?from=YYYY-MM-DD&to=YYYY-MM-DD` | Coordinator |

## Measurement and interpretation

- Official community totals include only `APPROVED` records.
- Generation/consumption values are platform-submitted readings, not independently verified meter telemetry. Meter photographs and electricity bills support OCR-assisted checks but do not constitute certified meter verification.
- `estimatedSelfConsumptionKwh` is an aggregate estimate and should not be interpreted as a time-matched physical self-consumption calculation.
- The impact endpoint reports an estimate only where a factor matches the installation area string and is effective by the reading period end. Each line includes the factor, source, effective date and calculation period. This is an estimate, not a verified environmental outcome. The cooperative must ensure installation area values match its configured factor-region labels.
- The platform does not trade electricity, allocate energy legally, reserve shared capacity or control grid dispatch.

## Testing

The repository includes backend integration/unit tests under `backend/src/test/`, including reading anomaly/image and two-document verification tests. The `docs/` folder currently contains ERD, UML and workflow diagrams; the previously referenced `docs/TEST_PLAN.md`, `docs/IMPLEMENTATION_STATUS.md` and Postman collection are not present in this archive. Run backend tests with `cd backend && ./mvnw test` (or `mvn test` if Maven is installed); build the frontend with `cd frontend && npm run build`.

**Execution status:** source files and automated tests are included in the archive. The source archive inspection does not establish that the tests, frontend build, database integration or deployment have been run successfully. Run the commands above in an environment with the prerequisites and record the actual results.

## Important hardening / remaining work before production

- Flyway dependency and an initial migration file are present, but Flyway is disabled in `application.yml`; enable/configure migrations and verify schema alignment. Add managed secrets, refresh-token rotation, account verification, password reset, rate limiting and security audit review.
- Add service-layer transaction boundaries and a persistent audit-event log; current entities include timestamps and review records, but not a full immutable audit trail.
- CSV upload imports rows directly using Apache Commons CSV. It requires `period_start`, `period_end`, `generation_kwh` and `consumption_kwh` headers (header matching is case-insensitive; compact header variants are also accepted). Each accepted row is saved as a pending reading; row-level errors are returned for invalid rows. General column mapping and idempotency tooling are not provided.
- The current reading workflow supports a new reading that supersedes an earlier approved reading. When the new reading is approved, the earlier approved record is marked `SUPERSEDED`. The prior README's separate correction/revision-snapshot API is not present in this source snapshot.
- Quality screening flags solar capacity-plausibility excesses, historical generation/consumption deviations and gaps between approved reading periods. Thresholds are configurable through `ANOMALY_*` settings. These are decision-support warnings, not proof of fraud, meter failure or missing data.
- Add member-meter support, cooperative membership model, organization isolation and pagination/filtering for all large lists.
- Emission-factor creation, listing, deletion and factor-backed impact estimates are implemented in source; update, overlap prevention and automated factor verification remain outstanding.
- Add a maintained API collection, complete negative/error cases and broader automated integration/security tests.
- Docker Compose, Dockerfiles and Nginx reverse-proxy configuration are not included in this source archive. CI, structured logs, accessibility review and genuine workflow screenshots remain outstanding.

The frontend includes a self-service registration screen. The user password-hash field is excluded from Jackson serialization to reduce the risk of leaking it through nested entity responses. This is a classroom prototype source package, not a certified energy-management system. Do not claim unimplemented items as completed on a resume or project demonstration.
