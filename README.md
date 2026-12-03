# 🎉 EventHive API

A REST API for an event and ticket booking platform. Organizers create and manage events; attendees browse events, book tickets with automatic seat checks and price calculation, and cancel their bookings.

- **Live API:** https://eventhive-api-zeta.vercel.app
- **Interview video:** https://drive.google.com/drive/folders/1fo17V3Ff6-6xlhpO0su1X3xsua0KG-ch?usp=sharing

---

## Tech Stack

| | |
| :--- | :--- |
| Runtime | Node.js 24 (LTS) |
| Language | TypeScript (strict mode) |
| Framework | Express 5 |
| Database | PostgreSQL on Neon, using the native `pg` driver (`Pool`) and raw, parameterized SQL — no ORM |
| Auth | `jsonwebtoken` (JWT) and `bcrypt` (10 salt rounds) |
| Validation | Zod, through a custom validation middleware |
| Errors | Centralized error-handling middleware with a custom `AppError` class |
| Deployment | Vercel (API) + Neon (database) |

## Features

- Signup and login with hashed passwords and JWTs (`Authorization: Bearer <token>` or `Authorization: <token>`)
- Role-based access: `attendee` and `organizer`
- Organizers create, update and delete **their own** events
- Public event listing with case-insensitive search on title and description
- Ticket booking inside a database transaction with a row lock, so seats can never be oversold
- Seat recalculation when an event's `total_seats` changes
- Booking history and cancellation, which returns seats to the event
- Database-level integrity with `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints

---

## Getting Started

### Prerequisites
- Node.js 22.x or 24.x
- A PostgreSQL database (for example a free [Neon](https://neon.tech) project)

### Setup

```bash
git clone https://github.com/thinkGrow/eventhive-api.git
cd eventhive-api
npm install
cp .env.example .env    # then fill in your values
npm run dev
```

The tables are created automatically on startup (`CREATE TABLE IF NOT EXISTS`).

### Environment Variables

See [`.env.example`](.env.example):

```env
PORT=8080
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

### Scripts

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start the dev server with auto-reload (tsx) |
| `npm run build` | Bundle to `dist/` (tsup) |
| `npm start` | Run the built server |
| `npm run typecheck` | Type-check without emitting files |

---

## Project Structure

```text
src/
├── app.ts                    # Express app: middleware, routes, error handling
├── server.ts                 # Startup: create tables, then listen
├── config/
│   ├── env.ts                # Environment variables
│   └── db.ts                 # pg Pool and table creation
├── middleware/
│   ├── auth.middleware.ts    # JWT verification and role checks (sets req.user)
│   ├── validate.middleware.ts# Zod request body validation
│   └── error.middleware.ts   # Centralized error handler and JSON 404
├── types/
│   └── express.d.ts          # Adds req.user to Express's Request type
├── utils/
│   ├── AppError.ts           # Error class with an HTTP status code
│   ├── parseId.ts            # Validates :id route params
│   └── transaction.ts        # BEGIN / COMMIT / ROLLBACK helper
└── modules/
    ├── auth/                 # route → controller → service (+ validation)
    ├── event/
    └── booking/
```

Each request flows **route → (auth) → (validation) → controller → service → database**.

---

## Database Schema

| Table | Key columns and rules |
| :--- | :--- |
| `users` | `email` UNIQUE · `role` CHECK in (`attendee`, `organizer`), default `attendee` · `password` stored as a bcrypt hash |
| `events` | `total_seats` > 0 · 0 ≤ `available_seats` ≤ `total_seats` · `price` NUMERIC(10,2) ≥ 0 · `organizer_id` → `users.id` |
| `bookings` | `tickets_booked` > 0 · `status` CHECK in (`confirmed`, `cancelled`) · `event_id` → `events.id` ON DELETE CASCADE · `attendee_id` → `users.id` |

All tables have `created_at` and `updated_at` (`TIMESTAMPTZ`); `updated_at` is refreshed on every update.

---

## API Reference

Base URL: `https://eventhive-api-zeta.vercel.app/api/v1`

Protected endpoints need the token from login in the `Authorization` header, as `Bearer <token>` or just `<token>`.

### Response format

```json
{ "success": true, "message": "Operation description", "data": {} }
```
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

### Endpoints

| # | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events?search=` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Organizer who created it |
| 7 | DELETE | `/events/:id` | Organizer who created it |
| 8 | POST | `/bookings` | Any logged-in user (not for own events) |
| 9 | GET | `/bookings` | Any logged-in user (own bookings) |
| 10 | PATCH | `/bookings/:id/cancel` | The user who made the booking |

---

### 1. Sign up — `POST /auth/signup`

`role` is optional and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```
Errors: `400` validation · `409` email already registered

### 2. Log in — `POST /auth/login`

```json
{ "email": "sarah@eventhive.com", "password": "securePassword123" }
```

**200**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com", "role": "organizer" }
  }
}
```
The token payload is `{ "id", "role" }`. Errors: `400` validation · `401` invalid email or password (same message for both)

### 3. Create event — `POST /events` 🔒 organizer

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201** — `available_seats` starts equal to `total_seats`; `organizer_id` comes from the token.
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` validation · `401` · `403` not an organizer

### 4. List events — `GET /events`

Optional `?search=` does a case-insensitive partial match on `title` or `description`. Results are newest first.

**200** — `{ "success": true, "message": "Events retrieved successfully", "data": [ ...events ] }` (empty result: `"data": []`)

### 5. Get one event — `GET /events/:id`

**200** — the event plus its organizer:
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "...": "...",
    "organizer_id": 1,
    "organizer": { "id": 1, "name": "Sarah Connor", "email": "sarah@eventhive.com" },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```
Errors: `400` invalid id · `404` event not found

### 6. Update event — `PATCH /events/:id` 🔒 owner

Send any of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one). Only the fields sent are changed.

```json
{ "title": "TypeScript Masterclass", "total_seats": 60 }
```

When `total_seats` changes, `available_seats = new total_seats − confirmed tickets sold`. For example, 50 seats with 10 sold, updated to 60, gives 50 available. A new total below the tickets sold is rejected. Changing `price` only affects future bookings.

**200** — `{ "success": true, "message": "Event updated successfully", "data": { ...updated event } }`

Errors: `400` validation / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404`

### 7. Delete event — `DELETE /events/:id` 🔒 owner

Blocked while the event has `confirmed` bookings. Its `cancelled` bookings are deleted with it.

**200** — `{ "success": true, "message": "Event deleted successfully", "data": null }`

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404`

### 8. Book tickets — `POST /bookings` 🔒

```json
{ "event_id": 1, "tickets_booked": 2 }
```

Checked in this order: event exists (`404`) → not your own event (`403`) → event not passed (`400`) → enough seats (`400`). Then `total_price = price × tickets_booked`, the seats are taken and the booking is saved — all in one transaction.

**201**
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```
Errors: `400` validation / insufficient seats / event already passed · `401` · `403` · `404`

### 9. My bookings — `GET /bookings` 🔒

Only the caller's bookings, newest first.

**200**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```
Errors: `401`

### 10. Cancel booking — `PATCH /bookings/:id/cancel` 🔒 booking owner

Checked in this order: booking exists (`404`) → it's yours (`403`) → not already cancelled (`409`) → event not started (`400`). Then the status becomes `cancelled` and the seats go back to the event.

**200** — `{ "success": true, "message": "Booking cancelled successfully", "data": { ...booking, "status": "cancelled" } }`

Errors: `400` invalid id / event already passed · `401` · `403` · `404` · `409` already cancelled

---

## Status Codes

| Code | Meaning |
| :--- | :--- |
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation error, invalid input, or a broken business rule |
| 401 | Missing, invalid or expired token |
| 403 | Wrong role, or not the owner |
| 404 | Resource or route not found |
| 409 | Duplicate email, or booking already cancelled |
| 500 | Unexpected server error (details are never exposed) |
