# EventHive – Event & Ticket Booking API

A modular REST API for managing community events and ticket bookings. Organizers create and manage events with seat-count inventory; attendees browse, search, book and cancel tickets. Built with Express 5, TypeScript (strict mode) and PostgreSQL using raw parameterized SQL.

## Links

| | |
| :--- | :--- |
| **Live API** | https://event-hive-phi-hazel.vercel.app |
| **GitHub Repository** | https://github.com/kamrulsaad/assignment2-expressjs |
| **Interview Video** | https://drive.google.com/file/d/1WFrxsI95HYyu4Duj2MFVizFzbvpB6_eu/view?usp=drive_link |

## Features

- JWT authentication (`Authorization: Bearer <token>` or `Authorization: <token>`)
- Role-based access control for `attendee` and `organizer`
- Event CRUD with ownership checks and case-insensitive search on title/description
- Ticket booking with seat validation, automatic price calculation and seat restoration on cancel
- Request validation with Zod, returning field-level errors
- Centralized error handling with a custom `AppError` class
- Passwords hashed with bcrypt and never returned in responses
- Database integrity enforced with `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints

## Tech Stack

Node.js · TypeScript · Express 5 · PostgreSQL (`pg` Pool, no ORM) · bcryptjs · jsonwebtoken · Zod · tsup · Vercel · NeonDB

## Project Structure

```text
src/
├── app.ts                      # Express app, middleware and route mounting
├── server.ts                   # Entry point: initializes DB tables and starts the server
├── config/
│   ├── db.ts                   # pg Pool and table creation
│   └── env.ts                  # Environment variables
├── middleware/
│   ├── auth.ts                 # JWT verification + role check
│   ├── validateRequest.ts      # Zod request body validation
│   ├── globalErrorHandler.ts   # Centralized error responses
│   └── logger.ts
├── modules/
│   ├── auth/                   # signup, login
│   ├── users/                  # shared user queries
│   ├── events/                 # event CRUD + search
│   └── bookings/               # book, my bookings, cancel
├── types/                      # shared types, roles, req.user typing
└── utils/                      # AppError, sendResponse
```

Each module follows `route → controller → service`. All database operations live in the service files.

## Getting Started

### Prerequisites

- Node.js 22.x or 24.x
- A PostgreSQL database (e.g. NeonDB)

### Installation

```bash
git clone https://github.com/kamrulsaad/assignment2-expressjs.git
cd assignment2-expressjs
npm install
```

### Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
PORT=8000
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require
JWT_SECRET=long_random_secret
JWT_EXPIRES_IN=7d
```

### Run

```bash
npm run dev      # development with watch mode
npm run build    # bundle to dist/ with tsup
npm start        # run the production build
```

Tables (`users`, `events`, `bookings`) are created automatically on startup.

## Database Schema

**users**: `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` | `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (≥ 0, 2 decimals), `organizer_id` → `users.id`, `created_at`, `updated_at`

**bookings**: `id`, `event_id` → `events.id` (cascade delete), `attendee_id` → `users.id`, `tickets_booked` (> 0), `total_price` (2 decimals), `status` (`confirmed` | `cancelled`, default `confirmed`), `created_at`, `updated_at`

## API Endpoints

Base URL: `https://event-hive-phi-hazel.vercel.app/api/v1`

| # | Method | Endpoint | Access |
| :-- | :-- | :-- | :-- |
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events?search=` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Organizer (owner) |
| 7 | DELETE | `/events/:id` | Organizer (owner) |
| 8 | POST | `/bookings` | Attendee or Organizer |
| 9 | GET | `/bookings` | Authenticated |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

Protected endpoints require the header `Authorization: Bearer <JWT_TOKEN>` (the `Bearer` prefix is optional).

### 1. User Registration

`POST /api/v1/auth/signup`

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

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

Errors: `400` validation failure · `409` email already registered

### 2. User Login

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

The JWT payload is `{ "id": <user id>, "role": "<role>" }`.

Errors: `400` validation failure · `401` invalid email or password

### 3. Create Event

`POST /api/v1/events` · Organizer only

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

**201 Created**: returns the event with `available_seats` equal to `total_seats` and `organizer_id` taken from the token.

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

Errors: `400` validation failure · `401` missing/invalid token · `403` not an organizer

### 4. Get All Events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` · Public

`search` does a case-insensitive partial match on `title` or `description`. Results are ordered by `created_at`, newest first. An empty result returns `"data": []`.

**200 OK**: `"message": "Events retrieved successfully"`, `data` is an array of events.

### 5. Get Single Event

`GET /api/v1/events/:id` · Public

**200 OK**: the event with its organizer.

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "...": "...",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id · `404` event not found

### 6. Update Event

`PATCH /api/v1/events/:id` · Organizer who created the event

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required). Only the provided fields change.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

When `total_seats` changes, `available_seats = new total_seats − confirmed tickets sold`. If that would be negative, the request is rejected with `400`. Changing `price` does not affect existing bookings.

**200 OK**: `"message": "Event updated successfully"`, `data` is the updated event.

Errors: `400` validation failure / empty body / `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete Event

`DELETE /api/v1/events/:id` · Organizer who created the event

Events with `confirmed` bookings cannot be deleted. Cancelled bookings are removed together with the event.

**200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book Event Tickets

`POST /api/v1/bookings` · Attendee or Organizer

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Rules: the event must exist (`404`), organizers cannot book their own events (`403`), the event must not have passed (`400`), and enough seats must be available (`400`). `total_price = price × tickets_booked`, and `available_seats` is decremented.

**201 Created**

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

Errors: `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. Get User Bookings

`GET /api/v1/bookings` · Any authenticated user

Returns only the caller's bookings, newest first. An empty list returns `"data": []`.

**200 OK**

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

Errors: `401` missing/invalid token

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` · The user who owns the booking

Rules: the booking must exist (`404`) and belong to the caller (`403`), must not already be cancelled (`409`), and the event must not have started (`400`). The booked tickets are added back to the event's `available_seats`.

**200 OK**: `"message": "Booking cancelled successfully"`, `data` is the booking with `"status": "cancelled"`.

Errors: `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is included for validation failures. Business-rule failures return a clear `message` only.

| Status | Meaning |
| :-- | :-- |
| `200` | Successful GET, PATCH, DELETE |
| `201` | Resource created |
| `400` | Validation failure or business-rule violation |
| `401` | Missing, expired or invalid token |
| `403` | Insufficient role or not the resource owner |
| `404` | Resource not found |
| `409` | Duplicate email or conflicting state |
| `500` | Unexpected server error |

## Deployment

The API is deployed on Vercel with the database hosted on NeonDB. The app is bundled with `tsup` and deployed with the Vercel CLI:

```bash
npm run build
vercel --prod
```
