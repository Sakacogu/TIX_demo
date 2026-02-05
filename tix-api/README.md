# 🎫 Tix API (Final Project)

RESTful API for a ticketing system (Tix-like) with:

- **Express.js + TypeScript**
- **PostgreSQL**
- **Vitest + Supertest** (integration tests)
- **Zod** for input validation
- **JWT** for authentication

## Quick start: run the project

### 1) Set up Postgres (Docker)
```bash
docker compose up -d
```

Create the test database (once):
```bash
docker exec -it tix_postgres psql -U postgres -c "CREATE DATABASE tix_test;"
```

### 2) Set up `.env`
```bash
cp .env.example .env
```

> **Remember to change `JWT_SECRET`** to a long random value.

### 3) Install dependencies and create schema/seed
```bash
npm install
npm run db:reset
```

### 4) Run the server
```bash
npm run dev
# API: http://localhost:3000
```

### 5) Run tests
```bash
npm test
```

---

## Endpoints (Use Cases)

### Health
- `GET /health`

### Authentication (UC4/UC5)
- `POST /auth/register`
- `POST /auth/login`

> Seed user in `seed.sql`:  
> `seed@example.com` / `Password123!`

### Categories
- `GET /categories`
- `GET /categories/:categoryId`
- `POST /categories` (JWT)
- `PATCH /categories/:categoryId` (JWT)
- `DELETE /categories/:categoryId` (JWT)

### Venues (UC3)
- `GET /venues`
- `GET /venues/:venueId` (returns venue + upcoming events)
- `POST /venues` (JWT)
- `PATCH /venues/:venueId` (JWT)
- `DELETE /venues/:venueId` (JWT)

### Events (UC1/UC2)
- `GET /events` (filters and sorting)
  - query params:
    - `categoryId`, `venueId`, `city`, `fromDate`, `toDate`
    - `sortBy=date|price|popularity`
    - `sortOrder=asc|desc`
    - `limit`, `offset`
- `GET /events/:eventId` (event + ticketTypes)
- `POST /events` (JWT)
- `PATCH /events/:eventId` (JWT)
- `DELETE /events/:eventId` (JWT)

### Tickets (Ticket types)
- Tickets are modeled as `ticket_types` and returned by `GET /events/:eventId`.
- `GET /ticket-types/:ticketTypeId`
- `POST /ticket-types` (JWT)
- `PATCH /ticket-types/:ticketTypeId` (JWT)
- `DELETE /ticket-types/:ticketTypeId` (JWT)

### Bookings / Purchases (UC6/UC7/UC8) — requires JWT
- `POST /bookings` (buy tickets)
  - To simulate payment failure: `"paymentToken": "fail"` ⇒ **402**
- `GET /bookings` (booking history)
- `POST /bookings/:bookingId/cancel` (cancel)

### Profile (UC9/UC10) — requires JWT
- `GET /users/me`
- `PATCH /users/me`
- `DELETE /users/me` (cancels future bookings and deletes the account)

---

## Business rules (requirements)

- **No overbooking:** `ticket_types.remaining_quantity` is reduced in a transaction + `FOR UPDATE`.
- **Cancellation returns tickets:** `remaining_quantity` increases again.
- **Cancellation >24h:** otherwise `400 BUSINESS_RULE_VIOLATION`.
- **No booking past events:** otherwise `400 BUSINESS_RULE_VIOLATION`.
- **Email uniqueness:** `409 CONFLICT`.
- **Passwords:** always hashed (bcrypt); seed user uses `pgcrypto crypt()`.

---

## Structure

- `routes/` – REST endpoints
- `controllers/` – request/response
- `services/` – business logic + DB queries
- `schemas/` – Zod validation
- `middleware/` – auth, validation, error handler
- `sql/` – schema + seed
- `tests/` – Vitest + Supertest
