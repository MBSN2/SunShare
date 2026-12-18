# SunShare — Community Renewable Energy Exchange

SunShare is an educational information and coordination prototype based on the supplied five-page project brief. It centralizes renewable installation profiles, member-submitted period readings, coordinator approval, approved-only community indicators, initiative posts and CSV reporting. It is **not** a utility meter, electricity marketplace, grid-dispatch tool or legally binding energy-allocation system.

## Technology

- Backend: Java 17+, Spring Boot 3.3, Spring Web, Spring Security, JWT, Bean Validation, Spring Data JPA / Hibernate, OpenAPI.
- Database: MySQL 8+.
- Frontend: React 18, Vite, React Router, Axios, Bootstrap, Chart.js.
- API collection: `postman/SunShare.postman_collection.json`.

## Repository layout

```text
backend/       Spring Boot REST API
frontend/      React web application
database/      MySQL reference schema
docs/          ERD, architecture and test plan
postman/       API collection
```

## Prerequisites

- JDK 17 or newer
- Maven 3.9+
- Node.js 20+ and npm
- MySQL 8+


## Docker deployment (local demonstration)

Docker Compose is provided for a repeatable local demo. It starts MySQL 8.4, builds the Spring Boot API, and serves the React app through Nginx on `http://localhost:8081` (the API is reverse-proxied under `/api`). This is a local demonstration setup, not a hardened public deployment.

```bash
cp .env.docker.example .env
# Edit .env and replace all three placeholder secrets with unique random values.
docker compose up --build
```

Wait for the database health check and the backend startup, then open `http://localhost:8081`. Stop with `docker compose down`; preserve the database volume. To erase the local demo database as well, use `docker compose down -v` (destructive). The first MySQL initialization runs `database/schema.sql`; later schema changes are handled by the prototype's Hibernate `ddl-auto: update`.

## 1. Database

Create a MySQL database/user or allow the default local connection to create the `sunshare` database. Run `database/schema.sql` if you want the reference DDL in advance. The JPA mappings are configured with `ddl-auto: update` for this classroom prototype; for production, replace this with Flyway/Liquibase migrations and `validate`.

Default local connection (development only): `jdbc:mysql://localhost:3306/sunshare`, user `root`, password `root`. Override with `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`.

## 2. Backend

```bash
cd backend
export DB_URL='jdbc:mysql://localhost:3306/sunshare?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
export DB_USERNAME='root'
export DB_PASSWORD='your-local-password'
export JWT_SECRET='replace-with-a-random-secret-of-at-least-32-bytes'
export CORS_ORIGIN='http://localhost:5173'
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

### Create the coordinator demo account

1. Register a normal account through `/api/auth/register`.
2. Promote that account manually in the local development database only:

```sql
UPDATE users SET role='COORDINATOR' WHERE email='coordinator@example.com';
```

3. Sign in again to receive a token with coordinator role. Do not expose this database promotion process in a public deployment; use a controlled administrator provisioning flow.

## 4. Frontend

```bash
cd frontend
npm install
# Optional: export VITE_API_URL=http://localhost:8080/api
npm run dev
```

Open `http://localhost:5173`. Create an account from the Register link, then sign in. Prosumer-only installation creation and reading submission require a `PROSUMER` account. The review queue and CSV report require a `COORDINATOR` account.

## Main workflows implemented

1. Register/login using BCrypt password hashing and signed JWT access tokens.
2. Prosumer registers an installation (type, capacity, commissioning date and area).
3. Prosumer submits a period reading; server validates non-negative quantities, period order, owner access, duplicate period and a configurable capacity-derived plausibility ceiling.
4. Coordinator lists pending readings and approves/rejects them; review decision and a member notification are stored.
5. Community insight aggregates generation, consumption and a simple estimated self-consumption indicator from **approved readings only**.
6. Members submit opportunity posts; posts remain pending until a coordinator publishes/rejects them.
7. Coordinator exports approved readings to CSV.
8. Coordinator configures dated regional emission factors; impact report calculates disclosed estimates only where a matching factor exists.
9. Prosumer uploads a CSV for row-level validation preview; preview does not silently import records.
10. Members/coordinators can inspect rule-based capacity-threshold quality flags.
11. Owners can submit a correction to a previously reviewed reading; the prior values/status/actor/note are preserved in an immutable revision snapshot and the corrected reading returns to PENDING.
12. Quality screening identifies calendar months without an approved reading for each commissioned installation.

## Backend implementation guide (Spring Boot)

The backend is the application’s trusted layer. React sends requests to the REST API; the backend authenticates the caller, checks the caller’s role and record ownership, validates input, applies the workflow rules, and persists data through Spring Data JPA. The browser must never connect directly to MySQL or contain the JWT signing secret.

### Backend source structure (IDE package order)

The backend source tree is organized by business feature. The order below follows the package layout shown in the project screenshots: authentication first, shared error handling, community and configuration, then energy and member workflows, followed by security and the application entry point.

```text
backend/
├── .mvn/
│   └── wrapper/
│       └── maven-wrapper.properties
├── src/
│   ├── main/
│   │   ├── java/com/sunshare/
│   │   │   ├── auth/
│   │   │   │   ├── AuthController.java
│   │   │   │   ├── AuthService.java
│   │   │   │   ├── LoginRequest.java
│   │   │   │   ├── RegisterRequest.java
│   │   │   │   ├── Role.java
│   │   │   │   ├── User.java
│   │   │   │   ├── UserController.java
│   │   │   │   └── UserRepository.java
│   │   │   ├── common/
│   │   │   │   └── GlobalExceptionHandler.java
│   │   │   ├── community/
│   │   │   │   ├── CommunityController.java
│   │   │   │   ├── CommunityPost.java
│   │   │   │   ├── CommunityRepository.java
│   │   │   │   └── CommunityService.java
│   │   │   ├── config/
│   │   │   │   └── SecurityConfig.java
│   │   │   ├── emission/
│   │   │   │   ├── EmissionFactor.java
│   │   │   │   └── EmissionFactorRepository.java
│   │   │   ├── energy/
│   │   │   │   └── (energy domain classes and services)
│   │   │   ├── insight/
│   │   │   │   ├── InsightController.java
│   │   │   │   └── InsightService.java
│   │   │   ├── installation/
│   │   │   │   ├── Installation.java
│   │   │   │   ├── InstallationController.java
│   │   │   │   ├── InstallationRepository.java
│   │   │   │   └── InstallationService.java
│   │   │   ├── listing/
│   │   │   │   └── (listing domain classes and services)
│   │   │   ├── notification/
│   │   │   │   ├── Notification.java
│   │   │   │   ├── NotificationController.java
│   │   │   │   ├── NotificationRepository.java
│   │   │   │   └── NotificationService.java
│   │   │   ├── reading/
│   │   │   │   ├── EnergyReading.java
│   │   │   │   ├── ReadingController.java
│   │   │   │   ├── ReadingRepository.java
│   │   │   │   └── ReadingService.java
│   │   │   ├── security/
│   │   │   │   ├── CustomUserDetailsService.java
│   │   │   │   ├── JwtAuthenticationFilter.java
│   │   │   │   └── JwtService.java
│   │   │   └── BackendApplication.java
│   │   └── resources/
│   │       ├── db.migration/
│   │       └── application.yml
│   └── test/
│       ├── java/com/sunshare/
│       │   ├── energy/
│       │   ├── installation/
│       │   ├── listing/
│       │   └── BackendApplicationTests.java
│       └── resources/
│           └── application-test.yml
├── target/                         # generated by Maven; do not commit
├── .env.example
├── .gitignore
├── mvnw
├── mvnw.cmd
└── pom.xml
```

**Note:** `target/` is Maven build output, not source code. It is generated by `mvn package` or `mvn test` and should normally be excluded from Git. The screenshots show the package names and files listed above; expand the `energy/` and `listing/` branches with their exact class names as those folders are populated. Do not add IDE metadata such as `.idea/` to the application source tree or commit it unless your team has a specific reason.

### Package responsibilities

| Package | Responsibility | Typical contents |
|---|---|---|
| `auth` | Registration, login, account identity and role definitions | Controllers, service, request DTOs, `User`, `UserRepository`, `Role` |
| `common` | Shared API error handling | `GlobalExceptionHandler` |
| `community` | Community initiative posts and moderation | Controller, entity, repository and service |
| `config` | Spring application and security configuration | `SecurityConfig` |
| `emission` | Configurable emissions factors and their sources/effective dates | `EmissionFactor`, repository |
| `energy` | Energy-domain calculations and supporting energy logic | Energy classes/services (add exact class names from this package) |
| `insight` | Community and installation analytics | `InsightController`, `InsightService` |
| `installation` | Renewable installation registration and ownership | Entity, controller, repository and service |
| `listing` | Listing/opportunity-related functionality | Listing domain classes and services |
| `notification` | In-app notifications and read state | Entity, controller, repository and service |
| `reading` | Generation/consumption reading submission, validation and review workflow | Entity, controller, repository and service |
| `security` | Loading authenticated users and validating JWT bearer tokens | `CustomUserDetailsService`, `JwtAuthenticationFilter`, `JwtService` |

### Recommended implementation flow

1. `auth` registers users and authenticates login requests.
2. `security` loads the user, validates JWTs and establishes the authenticated identity; `config` connects the security filter chain and endpoint permissions.
3. `installation` lets a prosumer register and manage installations owned by that account.
4. `reading` accepts period readings, validates dates/quantities/duplicates and applies the pending-review workflow.
5. `notification` informs members when relevant workflow events occur.
6. `community` manages member initiatives and coordinator moderation.
7. `insight` aggregates approved readings for community and installation views.
8. `emission` supplies dated, sourced factors used by impact estimates.
9. `common` returns consistent API errors when validation, authorization or business rules fail.

Keep controllers focused on HTTP input/output, services responsible for business rules and transaction boundaries, repositories responsible for database access, and entities responsible for persisted domain state. Request DTOs should contain only client-writable fields; derive owner IDs, roles and workflow statuses on the server.

### Backend responsibilities and request lifecycle

1. **HTTP request:** React/Axios sends JSON or multipart form data to `/api/...`.
2. **Authentication:** `JwtFilter` reads `Authorization: Bearer <token>`, validates the signature/expiry through `JwtService`, and establishes the authenticated principal.
3. **Authorization:** Spring Security and `@PreAuthorize` restrict coordinator/prosumer operations. The controller also checks record ownership for installation and reading resources.
4. **Validation:** Jakarta Bean Validation checks required values, email format, minimum password length and non-negative decimal readings. Additional business checks return appropriate conflict or semantic-validation responses.
5. **Persistence:** Repository interfaces use Hibernate/JPA to read and write MySQL entities.
6. **Response:** Controllers return JSON, CSV or a structured error response. Notifications and review records are persisted for relevant workflow events.

### Authentication and roles

- `POST /api/auth/register` creates a member or prosumer account. Passwords are encoded with BCrypt; the submitted role cannot be used to create a coordinator account.
- `POST /api/auth/login` checks the BCrypt password and returns a signed JWT plus the account name and role.
- Send the returned token as `Authorization: Bearer <token>` on protected API requests.
- The three application roles are `MEMBER`, `PROSUMER` and `COORDINATOR`.
- Coordinator provisioning in this classroom package is a manual local-database operation described above. Do not expose manual role promotion in a public environment.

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

Use the `token` value from the login response in the `Authorization` header for subsequent requests. Do not paste real passwords or production secrets into source control, screenshots or a public Postman environment.

### Core backend business rules

| Area | Server-side rule | Expected behavior |
|---|---|---|
| Installation | Prosumer creates an installation for their own account | Owner is derived from the JWT principal, not accepted from the request body |
| Reading period | End date cannot precede start date | Invalid period is rejected |
| Reading values | Generation and consumption must be non-negative | Bean Validation rejects negative values |
| Duplicate reading | Same installation and period cannot be submitted twice | Conflict response; use correction workflow for a reviewed reading |
| Capacity plausibility | Generation is compared with `capacity kW × 24 × 31` | Above-threshold reading is rejected or flagged, depending on endpoint |
| Review | Only pending readings can be approved/rejected | Coordinator decision is recorded; owner is notified |
| Community totals | Only `APPROVED` readings are aggregated | Pending/rejected readings are excluded |
| Correction | Owner can correct a previously reviewed reading with a reason | Previous values are snapshotted; corrected reading returns to `PENDING` |
| CSV preview | File must be non-empty and at most 2 MB; expected four columns | Preview only; valid rows are not automatically imported |
| Emissions | A matching region/effective factor is required | Estimate includes factor and source disclosure |

### Main data model

- **AppUser:** account identity, email, BCrypt password hash and role.
- **Installation:** owner, installation type, rated capacity in kW, commissioning date and area/region label.
- **EnergyReading:** installation, start/end dates, generation and consumption in kWh, status and timestamps.
- **ReadingReview:** coordinator, decision, comment and review timestamp.
- **ReadingRevision:** snapshot of previous reading values/status, the correcting user and correction note.
- **CommunityPost:** member initiative or opportunity post and moderation status.
- **EmissionFactor:** region, kg CO₂ per kWh, source and effective date.
- **Notification:** recipient, message and read timestamp.

The SQL reference schema is in `database/schema.sql`; the JPA entity mappings are in `backend/src/main/java/com/sunshare/model/`. The entity mappings and SQL file should be checked together whenever the model changes. The project currently uses Hibernate schema update for the classroom prototype; production deployments should use versioned Flyway or Liquibase migrations.

### Backend configuration reference

The Spring configuration reads values from environment variables. Typical local values are:

| Variable | Purpose | Example for local development |
|---|---|---|
| `DB_URL` | JDBC connection URL | `jdbc:mysql://localhost:3306/sunshare?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | Set your own local password |
| `JWT_SECRET` | Secret used to sign JWTs | Random secret of at least 32 bytes |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:5173` |

Never use the sample values as production credentials. Generate a unique JWT secret and use a secret manager or deployment environment variables for real deployments.

### Backend commands and diagnostics

From the repository root:

```bash
cd backend
mvn clean test                 # compile and run backend tests
mvn spring-boot:run            # start the API on the configured server port
mvn clean package              # create the executable JAR
```

Useful local endpoints:

- API base: `http://localhost:8080/api`
- OpenAPI description: `http://localhost:8080/v3/api-docs`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html` (the exact redirect may depend on springdoc version/configuration)

If startup fails, check that MySQL is running, the database credentials match, the database is reachable, and `JWT_SECRET` is configured. If a protected endpoint returns `401`, sign in again and send the bearer token. A `403` generally means the token is valid but the account role or record ownership does not permit the operation. A `409` indicates a conflicting state such as a duplicate period or a reading that is no longer pending.

### API error semantics

The intended HTTP semantics are: `400` malformed or field-invalid request; `401` missing/invalid authentication; `403` authenticated but not permitted; `404` record not found; `409` duplicate/conflicting workflow state; and `422` a syntactically valid request that violates a business rule. Inspect the JSON response body for the error message and field details. Exact response shape can vary by exception path and should be standardized further before production.

## API summary

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| POST / GET | `/api/installations` | Prosumer create; authenticated list |
| GET | `/api/installations/{id}` | Owner / coordinator |
| POST | `/api/installations/{id}/readings` | Prosumer owner |
| GET | `/api/readings?status=PENDING&page=0&size=20` | Coordinator |
| PATCH | `/api/readings/{id}/review` | Coordinator |
| PATCH | `/api/readings/{id}/correction` | Owner prosumer; previously reviewed reading |
| GET | `/api/readings/{id}/revisions` | Owner / coordinator |
| GET | `/api/insights/community?from=YYYY-MM-DD&to=YYYY-MM-DD` | Authenticated member |
| GET | `/api/insights/installation/{id}` | Owner / coordinator |
| POST / GET | `/api/community-posts` | Authenticated submit; published list |
| PATCH | `/api/community-posts/{id}/moderate?status=PUBLISHED` | Coordinator |
| GET | `/api/reports/energy?period=monthly&from=&to=` | Coordinator, CSV |
| GET | `/api/notifications` | Authenticated user |
| GET | `/api/quality/summary` | Authenticated |
| POST | `/api/installations/{id}/readings/csv/preview` | Prosumer owner; multipart `file` |
| GET | `/api/quality/anomalies?months=12` | Authenticated |
| POST / GET | `/api/emission-factors` | Coordinator create; authenticated list |
| GET | `/api/reports/impact?from=YYYY-MM-DD&to=YYYY-MM-DD` | Coordinator |

## Measurement and interpretation

- Official community totals include only `APPROVED` records.
- Generation/consumption values are platform-submitted readings, not independently verified meter telemetry.
- `estimatedSelfConsumptionKwh` currently uses `min(total generation, total consumption)` as a simple aggregate indicator. It is not a time-matched physical self-consumption calculation.
- The impact endpoint reports an estimate only where a factor matches the installation area string and is effective by the reading period end. Each line includes the factor, source, effective date and calculation period. This is an estimate, not a verified environmental outcome. The cooperative must ensure installation area values match its configured factor-region labels.
- The platform does not trade electricity, allocate energy legally, reserve shared capacity or control grid dispatch.

## Testing

See `docs/TEST_PLAN.md` for acceptance scenarios and `docs/IMPLEMENTATION_STATUS.md` for an honest requirement-by-requirement status. Import the Postman collection and set its variables. Run backend tests with `cd backend && mvn test`; build the frontend with `cd frontend && npm run build`.

**Execution status:** this deliverable was generated as source code and documentation. The environment used to prepare it did not have Maven, MySQL or installed npm packages, so no successful backend compilation, database integration test, browser test, screenshot evidence or deployment is claimed. Run the commands above in an environment with the prerequisites and record the actual results.

## Important hardening / remaining work before production

- Add Flyway migrations, managed secrets, refresh-token rotation, account verification, password reset, rate limiting and security audit review.
- Add service-layer transaction boundaries and a persistent audit-event log; current entities include timestamps and review records, but not a full immutable audit trail.
- CSV upload currently provides a strict four-column preview (`period_start,period_end,generation_kwh,consumption_kwh`) with row-level validation; it does not import automatically, support quoted commas, or provide column mapping/idempotency keys. Valid rows must still be submitted through the normal reading endpoint.
- Correction history is implemented in source: a reviewed reading can be corrected by its owner, the previous values/status/actor/note are snapshotted, and the corrected reading returns to PENDING. It still needs transactional/integration tests.
- Quality screening flags capacity-ceiling violations, invalid periods and missing approved calendar months since installation commissioning. Rolling-average jumps and configurable thresholds remain to be implemented. Missing-month flags are completeness prompts, not proof that a reading is actually missing if a meter uses a different reporting cadence.
- Add member-meter support, cooperative membership model, organization isolation and pagination/filtering for all large lists.
- Emission-factor creation/listing and factor-backed impact estimates are implemented in source; update/delete, overlap prevention and automated verification remain outstanding.
- Add complete Postman negative/error cases and automated integration/security tests.
- Docker Compose, backend/frontend Dockerfiles and Nginx reverse-proxy configuration are included for local demonstration. CI, structured logs, accessibility review and genuine workflow screenshots remain outstanding.

The frontend includes a self-service registration screen. The user password-hash field is excluded from Jackson serialization to reduce the risk of leaking it through nested entity responses. This is a classroom prototype source package, not a certified energy-management system. Do not claim unimplemented items as completed on a resume or project demonstration.
