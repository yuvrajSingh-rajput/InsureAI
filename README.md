# InsureAI – Intelligent AI powered Insurance Management System

**InsureAI – Intelligent AI powered Insurance Management System** is an enterprise-grade, full-stack Java & React application with guarded Google Gemini AI capabilities. It streamlines policy discovery, schedule-driven premium collection, automated penalty tracking, multi-criteria policy searching, and AI-powered policy recommendations.

---

## 1. Architecture & Stack Overview

```mermaid
flowchart LR
    subgraph Client ["Frontend Client"]
        React["React 18 + TypeScript"]
        Tailwind["Tailwind CSS + shadcn/ui"]
        Router["React Router v6"]
        Query["TanStack Query"]
    end

    subgraph Server ["Backend (Spring Boot 3.4.3, Java 21)"]
        Security["Spring Security (Stateless JWT)"]
        RestAdvice["RFC-7807 ProblemDetail Advice"]
        Controllers["Feature Web Controllers"]
        Services["Business Services (service / service.impl)"]
        Mappers["DTO Mappers (mapper)"]
        Calculators["Pure Financial & Date Utilities (util)"]
        AIEngine["Spring AI & Fallback Engine"]
    end

    subgraph Data ["Database"]
        Flyway["Flyway Migrations (V1–V5)"]
        Postgres["Neon PostgreSQL"]
    end

    React -->|REST JSON /api/v1| Security
    Security --> Controllers
    Controllers --> Services
    Services --> Mappers
    Services --> Calculators
    Services --> AIEngine
    Services --> Flyway
    Flyway --> Postgres
```

### Technology Highlights
* **Backend:** Java 21, Spring Boot 3.4.3, Maven wrapper, Spring Web, Spring Security, Spring Data JPA, Spring AI (Google Gemini via OpenAI-compatible client), Flyway, springdoc-openapi (Swagger UI).
* **Database:** Neon Serverless PostgreSQL (Flyway migrations `V1`–`V5`).
* **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide icons, Recharts, TanStack Query, Axios.
* **Testing:** JUnit 5, AssertJ, Mockito, Vitest.

---

## 2. Key Business Rules & Architectural Standards

1. **Layering & Isolation:** Controllers accept and return Java 21 `record` DTOs. JPA entities never leave the service layer.
2. **Financial Precision:** All currency arithmetic is strictly performed using `BigDecimal` (scale 2, `RoundingMode.HALF_UP`). Floating-point arithmetic (`double`/`float`) is strictly forbidden.
3. **Automated Installment & Penalty Engine:**
   - Installment #1 is due on the policy start date.
   - Grace period end date = `dueDate + 1 month`.
   - Late payments (`paymentDate > gracePeriodEndDate`) incur a one-time **10% penalty** on the unpaid scheduled principal.
   - Payments settle accrued penalties first, then principal.
   - Concurrency safety: pessimistic row locking (`PESSIMISTIC_WRITE`) sorted by `installment_id` prevents deadlocks and double payments.
   - Payment audit records (`premium_payment`) are strictly append-only and enforced by a database trigger.
4. **Guarded AI Recommendations:**
   - Pre-filtering in Java guarantees the LLM only evaluates active, un-owned, age-eligible products.
   - Financial figures and entry ages are ALWAYS hydrated from the PostgreSQL database, never from model text.
   - Zero downtime: any AI timeout or format anomaly instantly triggers `FallbackRanker` with heuristic scoring (`generation_source = FALLBACK`). Never returns HTTP 500.
5. **Security & Role Scoping:**
   - Stateless JWT tokens with HMAC-SHA256.
   - Passwords hashed with BCrypt.
   - Service-layer ownership enforcement: `CUSTOMER` role is strictly locked to their own data; `AGENT` role (`priya.nair@healthdekho.com`) is authorized for cross-customer searches.

---

## 3. Quick Start & Prerequisites

### Prerequisites
* Java 21+ (`java -version`)
* Node.js 20+ (`node -v`)
* Neon Serverless PostgreSQL (`DATABASE_URL` or `NEON_DB_POSTGRES_URL` in `.env`)

### 1. Configure Environment, Neon PostgreSQL & Gemini AI (`.env`)
Copy `.env.example` to `.env` (or link directly via `neon init`):
```bash
copy .env.example .env
```

* **Database (Neon Serverless PostgreSQL):**
  Set `DATABASE_URL` (or `NEON_DB_POSTGRES_URL`) in `.env`. `NeonDatasourceEnvironmentPostProcessor` automatically maps the Neon PostgreSQL URI to JDBC with `sslmode=require`, and Flyway runs migrations on startup.

* **AI Provider Setup (Google Gemini via Spring AI):**
  1. Obtain a free Gemini API key from [Google AI Studio](https://aistudio.google.com).
  2. Set in `.env`:
     ```properties
     GEMINI_API_KEY=your_gemini_api_key_here
     GEMINI_MODEL=gemini-3.1-flash-lite
     GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
     ```
  3. Spring AI connects to Gemini via the OpenAI-compatible gateway across both `dev` and `prod` profiles.

* **Deterministic Fallback Behavior (High Availability):**
  If no API key is provided, if rate limits are hit, or if network timeouts occur, the system **never throws an HTTP 500**. The deterministic `FallbackRanker` scores and ranks candidate policies using IRDAI actuarial heuristic rules (`source = FALLBACK`).

### 3. Run Backend
```bash
cd backend
.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev
```
* Backend runs on: `http://localhost:8080`
* Swagger UI (OpenAPI): `http://localhost:8080/swagger-ui.html`
* Health Endpoint: `http://localhost:8080/actuator/health`

### 4. Run Frontend
```bash
cd frontend
pnpm install
pnpm run dev
```
* Frontend runs on: `http://localhost:5173`

---

## 4. Seed Accounts & Demo Logins

Password for all seeded accounts: **`Demo@1234`**

| Email | Role | Profile Context |
|---|---|---|
| `aarav.sharma@example.com` | `CUSTOMER` | Holds Term Policy `HDP-2026-0001` (#1 paid, #2 partial) |
| `meera.iyer@example.com` | `CUSTOMER` | Holds Health Policy `HDP-2026-0002` (Fully paid) |
| `rohan.verma@example.com` | `CUSTOMER` | Clean account (0 policies) — Ideal for AI advice & registration |
| `priya.nair@healthdekho.com` | `AGENT` | Cross-customer search & global policy viewing |

---

## 5. REST API Contract Summary (Base `/api/v1`)

| Method & Path | Description | Access |
|---|---|---|
| `POST /auth/login` | Email/password login returning JWT and user profile | Public |
| `GET /auth/me` | Current authenticated customer profile details | Authenticated |
| `GET /dashboard/summary` | KPI aggregates: active policies, sum insured, dues | CUSTOMER |
| `GET /policies/mine` | List all policies registered by current customer | CUSTOMER |
| `GET /products/available` | Active products excluding already owned policies | CUSTOMER |
| `GET /policies/registration-preview` | Live preview: maturity date, schedule, eligibility | CUSTOMER |
| `POST /policies` | Atomic policy registration and schedule generation | CUSTOMER |
| `GET /policies/{policyNumber}` | Policy header, totals, and installment schedule | Owner / AGENT |
| `POST /policies/{policyNumber}/payments` | Process installment payment(s) with penalty logic | Owner / AGENT |
| `GET /policies/{policyNumber}/payments` | Immutable payment audit trail | Owner / AGENT |
| `GET /policies/search` | Multi-criteria search by number, name, or DOB | Scoped / AGENT |
| `POST /recommendations` | Guarded AI policy recommendation generation | CUSTOMER |
| `GET /recommendations/latest` | Retrieve latest recommendation results | CUSTOMER |

---

## 6. Testing & Quality Verification

Run backend unit, integration, and smoke tests:
```bash
cd backend
.\mvnw.cmd test
```
* **82 tests** passing with 0 failures, 0 errors, 0 skipped.
* Covers pure date calculators, premium schedules, entry-age eligibility, payment calculations, 10% penalty application, Spring AI `ChatClient` fallback ranking, database seed compliance, and the full end-to-end capstone smoke suite (`CapstoneSmokeTest.java`).

Run frontend type check, unit tests, and production build:
```bash
cd frontend
npm run typecheck  # executes tsc --noEmit (0 type errors)
npm test           # executes Vitest test suite
npm run build      # compiles production Vite bundle into dist/
```

---
