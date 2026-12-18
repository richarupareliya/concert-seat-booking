# ENCORE

**Your next unforgettable night.**

ENCORE is a full-stack concert booking application built for a technical assessment. Fans can discover an event, compare views from different seats, reserve a group of seats for five minutes and print a confirmed ticket.

> **Assessment scope**  
> The catalogue contains **seven fictional concerts and 700 seats** across six cities. The application uses local SQLite storage, illustrative seat views and simulated payments. No money changes hands and tickets have no admission value.

## Problem statement

Two fans can see the same seat as available before either submits a reservation. The system must accept only one claim, avoid splitting a group when one seat is taken, release abandoned reservations and prevent duplicate bookings on payment retries. ENCORE checks availability and ownership in the API against the database, even when a browser displays stale data.

## Implemented functionality

| Area | What users can do |
| --- | --- |
| Home and discovery | Browse a featured show, upcoming concerts, genres and trending events. Search by artist or concert, filter by genre, city and maximum starting price, then sort by date or price. Trending uses sold-seat counts, with higher catalogue IDs breaking ties. |
| Event details | See the artist, description, date, time, venue, city, ticket categories and live inventory. Cards distinguish sold-out shows from those with all remaining seats temporarily held. |
| Favourites | Save or remove events. The browser keeps favourites in local storage across sessions. |
| Seat map | Select or deselect multiple numbered seats, review categories and totals, and distinguish available, selected, held and sold seats. Three-second polling retains valid selections and flags conflicts. |
| Reservations | Reserve the group, reload checkout without restarting the circular countdown, or cancel an unpaid hold. The server releases expired holds. |
| Checkout | Enter a name and email, choose a simulated approval or decline, and retry a decline while the original hold is valid. Submission controls prevent duplicate clicks during processing. |
| My Bookings | Review this tab’s saved receipts by booking ID, event, seat labels, amount and booking date. Reopen and print a ticket. Confirmed demo sales are final. |
| Interface | Use responsive navigation, a once-per-session splash screen, loading placeholders, connectivity alerts, retry actions and reduced-motion support. |

### Interactive seat previews and animations

Select one or more seats and choose **View from Seat**. The [preview component](client/src/SeatView.jsx) uses the category and row to estimate distance and the column to shift the viewing angle. VIP seats give a close view, Premium seats a middle-distance view and Standard seats a wider view. CSS perspective and Framer Motion position the stage, LED screens, moving lights and crowd silhouettes.

Switch among selected seats, pan left or right, zoom from 80% to 140%, or reset the camera. Close the modal to edit the selection. **Continue Booking** requests a hold for the entire selection. Opening the preview alone does not reserve seats.

Selection uses a spring effect and glow. The lock appears after the API confirms a hold. A payment indicator runs while the request is pending, and declines or reservation conflicts trigger a brief shake. A confirmed booking displays a checkmark, confetti, spotlights and a ticket that slides into view. These effects do not postpone API requests or change the hold deadline.

### Demo inventory

Each concert has a separate 10-by-10 map. The same label, such as J10, can be sold independently at every concert. The [catalogue](server/src/catalog.js) supplies event metadata and the [seed](server/prisma/seed.js) creates inventory. Prices are whole Indian rupees. The following are the initial prices before any sales or holds.

| ID | Artist and concert | Genre | Date in 2027 | Venue and city | From |
| ---: | --- | --- | --- | --- | ---: |
| 1 | Afterglow Live — Midnight Frequencies | Electronic | 12 Jun | Harbour Dome, Mumbai | ₹1,500 |
| 2 | The Ember Lines — Afterglow | Rock | 30 Jan | Copper Yard, Bengaluru | ₹1,200 |
| 3 | Mira Vale — Velvet Skies | Pop | 14 Feb | Harbour Dome, Mumbai | ₹1,800 |
| 4 | Arun Blue — Blue Hour | Jazz | 6 Mar | Riverside Hall, Delhi | ₹900 |
| 5 | Kairo West — City Static | Hip-hop | 27 Mar | Foundry Arena, Pune | ₹1,400 |
| 6 | Tara Sen — Wildflower Sessions | Folk | 17 Apr | Amber Gardens, Jaipur | ₹750 |
| 7 | Phase Atlas — Electric Tides | Dance | 22 May | Palms Amphitheatre, Goa | ₹2,000 |

Each show has 20 VIP seats in rows A–B, 30 Premium seats in C–E and 50 Standard seats in F–J. For Afterglow Live, these cost ₹5,000, ₹3,000 and ₹1,500 respectively.

## Run locally

Tested with Node.js **22.16.0** and npm **10.9.2**. Use Node.js 22.16 or later in the 22.x line. SQLite is local and requires no separate database service.

From the repository root, run the following on a fresh checkout. Stop existing ENCORE servers before setup. Keep an existing `server/.env` if you already have one.

```powershell
npm ci
Copy-Item server/.env.example server/.env
npm run db:setup
npm run dev
```

On macOS or Linux, replace the copy command with `cp server/.env.example server/.env`. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

### Environment variables

The [template](server/.env.example) contains local defaults. No API keys are required. Keep `server/.env` out of version control.

```dotenv
DATABASE_URL="file:./encore.db"
PORT=3000
```

| Variable | How it is used |
| --- | --- |
| `DATABASE_URL` | Prisma resolves the relative SQLite URL from `server/prisma/schema.prisma`. The default file is `server/prisma/encore.db`. |
| `PORT` | Express listens on this loopback port. The Vite development proxy reads the same setting. Restart both processes after changing it. |

`npm run db:setup` prepares the file, applies committed migrations, generates Prisma Client and seeds all seven concerts. For an existing installation, retain its database URL. Running `npm run db:seed` adds missing shows and updates the featured title without resetting seats, holds or bookings.

### Start and verify

Open [ENCORE](http://127.0.0.1:5173) and check [API health](http://127.0.0.1:3000/api/health). The expected response is `{"status":"ok","database":"connected"}`. Vite proxies `/api` to Express. Press Ctrl+C to stop both processes.

| Root command | Purpose |
| --- | --- |
| `npm test` | Run nine HTTP integration tests on a disposable SQLite database |
| `npm run build` | Produce the frontend bundle in `client/dist/` |
| `npm run db:seed` | Insert missing demo concerts, preserving existing bookings |

**Quick demo.** Open Afterglow Live and select A1 and C1 if available. The total should be ₹8,000. Choose **View from Seat**, compare both perspectives and press **Continue Booking**. Reload checkout and confirm the remaining time persists. Enter sample details, choose Failure and submit. Switch to Success before the deadline, submit again and print the ticket. Successful bookings persist in the local database.

## Technology stack and implemented architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Browser | React 19, JavaScript, Vite 7, Tailwind CSS 4, Framer Motion, Lucide React, CSS 3D | Discovery, seat map, previews, checkout and ticket |
| HTTP | Node.js 22, Express 5 | JSON routes, validation and error responses |
| Storage | Prisma 6, SQLite | Conditional writes, transactions and constraints |
| Verification | Node test runner, built-in SQLite support, Fetch | Isolated HTTP tests and concurrent requests |

```mermaid
flowchart LR
    UI["React client"] -->|"/api via Vite"| API["Express routes"]
    UI <-->|"Hold token, deadline, receipt"| Session["Tab session storage"]
    UI <-->|Favourites| Local["Browser local storage"]
    API --> Catalog["Fictional event catalogue"]
    API --> Service["Reservation service"]
    Timer["Startup and 10-second timer"] -->|Sweep| Service
    Service --> Prisma["Prisma Client"]
    API -->|Health and concert queries| Prisma
    Prisma --> DB[("SQLite")]
```

The [client](client/src/main.jsx) manages screen state. [Express routes](server/src/app.js) translate HTTP requests into [reservation operations](server/src/reservations.js). The [server entry point](server/src/index.js) schedules cleanup.

### Database schema

The [Prisma schema](server/prisma/schema.prisma) defines four models. The seat status enum contains `AVAILABLE`, `HELD` and `SOLD`. A local selection has no database status until the API accepts a hold.

| Model | Fields and constraints | Relationships |
| --- | --- | --- |
| Concert | Integer `id`, `title`, `startsAt` | One concert has many seats and holds |
| Seat | Integer `id`, `concertId`, `label`, `category`, integer `price`, `status`, nullable `holdId` | Unique label per concert. Each seat belongs to at most one hold |
| Hold | UUID `id`, `concertId`, `tokenHash`, indexed `expiresAt` | Groups seats for one concert and can have zero or one booking |
| Booking | UUID `id`, unique `holdId`, integer `total`, `createdAt` | Points to exactly one hold. Sold seats remain linked through that hold |

## Reservation and booking workflow

1. The browser reads the concert and seats. Selecting seats locally does not reserve them.
2. The API validates distinct seat IDs, creates a hold with a server-calculated deadline and conditionally changes matching seats from `AVAILABLE` to `HELD`.
3. The browser stores the hold ID, token and expiration in session storage. The countdown uses the absolute deadline, so refreshing does not restart it.
4. Cancellation or expiry releases unpaid seats to `AVAILABLE`. A simulated decline leaves a valid hold intact.
5. Approval changes all eligible seats to `SOLD` and creates a booking in the same transaction. The API calculates the total from stored seat prices. The client retrieves the booking for confirmation.

### Consistency guarantees

- **Atomic claims.** SQLite serializes writers. The transaction begins with a cleanup write before reading reservation state. A conditional update matches the concert, requested IDs and `AVAILABLE` status. If the affected count differs from the request size, throwing rolls back the new hold and every partial update. The caller receives HTTP 409.
- **Ownership and expiry.** The API returns a random 32-byte token and saves its SHA-256 hash. Payment, cancellation and ticket lookup verify ownership. Cleanup runs at startup, every ten seconds, during seat reads and inside hold, release and booking operations. The sale update checks the deadline again. A late sweep cannot extend a hold or release sold seats.
- **Payment idempotency.** After ownership verification, a retry returns the existing booking with HTTP 200. The first successful request returns 201. The unique `Booking.holdId` constraint enforces one booking per hold. A decline returns 402 and creates no booking.

## REST API

Use `http://127.0.0.1:3000/api` with the default port. Send request bodies as JSON. API timestamps use UTC and the concert page displays Indian Standard Time. Examples use a fresh inventory, shortened IDs and a token placeholder. Replace them with values from your responses. Array examples show a single entry.

| Method | Path | Success |
| --- | --- | --- |
| GET | `/health` | 200 with database status, or 503 if unavailable |
| GET | `/concerts` | 200 with concert array |
| GET | `/concerts/:id/seats` | 200 with current inventory |
| POST | `/holds` | 201 with hold, token and deadline |
| DELETE | `/holds/:id` | 204 with no body |
| POST | `/bookings` | 201 on creation, 200 on replay |
| GET | `/bookings/:id` | 200 with concert and sold seats |

### Health and event discovery

`GET /api/health` runs a database query. A successful check returns HTTP 200.

```json
{"status":"ok","database":"connected"}
```

`GET /api/concerts` returns the catalogue ordered by start time. This example shows the featured concert on a freshly seeded database.

```json
[{
  "id": 1,
  "artist": "Afterglow Live",
  "name": "Midnight Frequencies",
  "title": "Afterglow Live - Midnight Frequencies",
  "genre": "Electronic",
  "startsAt": "2027-06-12T14:00:00.000Z",
  "city": "Mumbai",
  "venue": "Harbour Dome",
  "base": 1500,
  "description": "A panoramic electronic set of analog synths, deep bass and a ring of light above the harbour.",
  "capacity": 100,
  "available": 100,
  "sold": 0,
  "startingPrice": 1500
}]
```

`startingPrice` is the lowest currently available price, falling back to the lowest inventory price if all seats are unavailable. Check `available` before offering a booking.

`GET /api/concerts/1/seats` returns an array with entries like

```json
[{"id":1,"concertId":1,"label":"A1","category":"VIP","price":5000,"status":"AVAILABLE"}]
```

### Reserve a seat

```http
POST /api/holds
Content-Type: application/json

{"concertId":1,"seatIds":[1]}
```

HTTP 201

```json
{"holdId":"h1","sessionToken":"<private-token>","expiresAt":"2026-12-18T07:39:33.482Z","seatIds":[1]}
```

Use 1–100 distinct numeric seat IDs from the selected concert. For example, `[1,21]` requests two seats on a fresh database. Keep the returned token private. Cancellation and payment accept `X-Session-Token` or a JSON `sessionToken` field.

### Cancel or pay

To release the hold, send the following request. HTTP 204 has no response body.

```http
DELETE /api/holds/h1
X-Session-Token: <private-token>
```

To book an active hold, skip cancellation and send

```http
POST /api/bookings
Content-Type: application/json
X-Session-Token: <private-token>

{"holdId":"h1","paymentResult":"success"}
```

HTTP 201, or HTTP 200 for a repeat request

```json
{"id":"b1","holdId":"h1","total":5000,"createdAt":"2026-12-18T07:35:00.000Z"}
```

### Retrieve the ticket

Send `GET /api/bookings/b1` with the original `X-Session-Token: <private-token>` header. The owner receives HTTP 200. Missing or incorrect tokens return 403.

```json
{
  "id": "b1",
  "holdId": "h1",
  "total": 5000,
  "createdAt": "2026-12-18T07:35:00.000Z",
  "concert": {"id":1,"title":"Afterglow Live - Midnight Frequencies","startsAt":"2027-06-12T14:00:00.000Z"},
  "seats": [{"id":1,"concertId":1,"label":"A1","category":"VIP","price":5000,"status":"SOLD"}]
}
```

### Errors

A seat conflict returns HTTP 409 with `{"error":"One or more seats are unavailable"}`. Refresh inventory before retrying. To simulate a decline, send `"paymentResult":"failed"` on an active hold.

| HTTP | Meaning |
| --- | --- |
| 400 | Invalid input, such as duplicate seat IDs or an unsupported payment outcome |
| 402 | Simulated decline. Retry before the original deadline |
| 403 | Missing or incorrect ownership token |
| 404 | Unknown concert or booking |
| 409 | Seat conflict, expired or released hold, or attempt to cancel a booked hold |

## Verified results

### Automated tests and build

The [integration suite](server/test/api.test.js) passed **9/9** on SQLite with zero failures or skips. The production frontend build passed. Repeating the seed preserves existing seat IDs, holds and sales.

| Scenario | Observed result |
| --- | --- |
| Health, concert and inventory | Connected, seven concerts, 100 seats per concert |
| Multi-seat booking | Five-minute hold, three sold seats, ₹9,500 confirmed total |
| Ownership, decline and release | Wrong token rejected with 403, decline returned 402, owner cancellation returned 204 |
| Atomic rollback | Duplicate IDs rejected with 400. Mixed available and sold seats returned 409 without claiming the free seat |
| Expired reservation | Payment returned 409 and the seat could be reserved again |
| Expiry sweep | Unpaid seats released, sold seats preserved |
| Payment retries | Concurrent submissions returned 201 and 200 with one booking ID. A further retry returned the same ID |
| Independent events and privacy | Booked J10 separately for all seven events. Missing and incorrect ticket tokens returned 403 |
| Single-seat contention | **Eight simultaneous hold requests for seat ID 7 produced one HTTP 201 and seven HTTP 409 conflicts.** The winner completed payment and the seat became `SOLD` |

### Browser checks

- Opened the correct 100-seat map for each of the seven events. Verified search, combined filters, saved favourites and selection retention across polling.
- Compared five distinct preview transforms. A1 and A10 both displayed 8 m with different horizontal angles. B1 displayed 10 m, D5 displayed 19 m and J10 displayed 41 m. These are illustrative estimates.
- Checked seat switching, both pan limits, zoom limits, reset, close, Escape, backdrop dismissal, mobile fit and Continue Booking.
- Verified checkout reload, cancellation, failed payment followed by successful retry, confirmation, booking lookup, print styling and reduced-motion mode. The expiry redirect was tested by advancing the browser clock. Separate backend tests expired database holds.

## Current limitations and future improvements

| Current limitation | Possible improvement |
| --- | --- |
| The demo uses fictional events, fixed ten-row layouts and estimated views. Distances and sightlines are illustrative. | Store venue-specific geometry, accessibility information and measured sightlines. |
| Ownership relies on a per-hold token. Customer details and printable receipts stay in the browser tab. Closing it can remove access to receipts even though sales persist in SQLite. | Add secure ticket recovery and optional cross-device access with explicit consent. |
| Payments are simulated. There is no charge, email delivery, refund or cancellation after a sale. | Integrate a payment sandbox, verified callbacks and a documented refund workflow before processing money. |
| SQLite serializes writes, the browser polls full inventories and cleanup runs in the API process. | Benchmark contention and introduce section-level updates and shared infrastructure as demand grows. |

## Scalability design note — proposed production architecture

**Design target only.** A 50,000-seat event with 500,000 users arriving in ten minutes averages about 833 arrivals per second before repeat requests or bursts. Arrival rate and concurrent sessions are different measures. The SQLite assessment has **not** been tested at this scale. No capacity for 500,000 concurrent users has been established. The six proposals below are outside the implemented application.

1. **Admission control.** Use a virtual waiting queue with signed admission tokens. Rate-limit requests and adjust admission to keep checkout traffic within measured capacity.
2. **Horizontal scaling.** Route requests through a load balancer to stateless API instances. Keep hold ownership and booking state in shared storage and cap database connection pools.
3. **PostgreSQL consistency.** Lock requested seat rows in a consistent ID order inside a short transaction. Recheck availability and expiry under lock, then commit the entire group or roll back. Retain unique booking constraints.
4. **Redis availability cache.** Cache section-level seat maps and counts with short lifetimes. Invalidate after committed changes. PostgreSQL remains authoritative for every hold and sale.
5. **Distributed expiration.** Have workers claim due holds in batches using `FOR UPDATE SKIP LOCKED`. Recheck expiry and payment state before release. Keep request-time deadline checks for delayed jobs.
6. **Idempotent payments, monitoring and load testing.** Persist provider idempotency keys and deduplicate payment events. Monitor queue depth, tail latency, lock waits, conflicts and duplicate sales. Load-test realistic bursts, popular sections, retries and worker failures before setting admission limits.
