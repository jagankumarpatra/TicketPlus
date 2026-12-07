# TicketPlus

**[Open the live TicketPlus app ↗](https://ticketplus-serverless-ops-fh7d.vercel.app/)**

### Find the event. Choose the seat. Bring your people.

TicketPlus is a multi-service event-ticketing project exploring a difficult real-world problem: **how do you keep a seat, a group payment and a live audience in sync?** This repository houses the shared contracts and the architecture map for the wider system.

[Read the master specification (PDF)](docs/TicketPlus_Project1_Master_Specification_v4.pdf) · [Deployment guide](https://github.com/jagankumarpatra/ticketplus-web/blob/main/docs/deployment.md)

> **Project status:** Implemented features and automated checks are a foundation, not a claim that every deployed journey is complete. Payment/refund provider verification, real-device QR camera check-in and the deployed AI experience need further work. See [Reality check](#reality-check).

## Product preview

![TicketPlus public site walkthrough](docs/demo/ticketplus.gif)

*Public site overview recorded before the latest journey updates; this is not a payment or refund demonstration.*

## The experience in four moves

| 01 · Discover | 02 · Reserve | 03 · Pay together | 04 · Enter |
| --- | --- | --- | --- |
| Browse events and dates | Pick a seat and receive a temporary hold | Pay individually or coordinate a split room | Retrieve a ticket and present its QR code |

Organizers have event and check-in tools; the organizer experience and role separation still need further refinement.

## Architecture at a glance

```mermaid
flowchart TB
    U["Customer / Organizer"] --> W["Web · Next.js"]
    W -->|HTTPS / JWT| G["Gateway · REST edge"]
    W <-->|"Socket.IO / JWT"| RT["Realtime service"]
    G --> B["Booking service · business rules"]
    G --> O["Serverless ops · integrations"]
    O -->|"internal API"| B
    B --> DB[("MongoDB · events, seats, bookings")]
    B <-->|"holds / events"| R[("Redis")]
    R -->|"Pub/Sub"| RT
    RT -->|"room authorization"| B
    O --> RP["Razorpay · orders, verification, refunds"]
    O --> AI["Gemini · concierge"]
    Q["QStash · signed scheduled sweep"] --> O
    C["Shared Zod contracts"] -.-> W & G & B & RT & O
```

### Repository map

| Repository | Responsibility | Hosting pattern |
| --- | --- | --- |
| **[TicketPlus](https://github.com/jagankumarpatra/TicketPlus)** | Shared schemas, types and whole-rupee split math | GitHub package dependency |
| **[ticketplus-web](https://github.com/jagankumarpatra/ticketplus-web)** | Customer and organizer interfaces | Vercel |
| **[ticketplus-gateway](https://github.com/jagankumarpatra/ticketplus-gateway)** | Authentication at the edge, routing and rate limiting | Render |
| **[ticketplus-booking-service](https://github.com/jagankumarpatra/ticketplus-booking-service)** | Events, seats, booking, split rooms and ticket state | Render + MongoDB + Redis |
| **[ticketplus-realtime-service](https://github.com/jagankumarpatra/ticketplus-realtime-service)** | Authenticated rooms and live event fan-out | Render + Redis |
| **[ticketplus-serverless-ops](https://github.com/jagankumarpatra/ticketplus-serverless-ops)** | Payment-provider, scheduled refund and AI integrations | Vercel functions |

## One seat, several moving parts

```mermaid
sequenceDiagram
    actor User
    participant Web
    participant Gateway
    participant Booking
    participant Redis
    participant Ops as Serverless ops
    participant Pay as Razorpay
    participant Live as Realtime
    User->>Web: Choose event and seat
    Web->>Gateway: Request seat hold
    Gateway->>Booking: Authenticated request
    Booking->>Booking: Apply booking and hold rules
    Booking->>Redis: Publish availability update
    Redis-->>Live: Seat event
    Live-->>Web: Refresh room subscribers
    Booking-->>Web: Hold / booking details
    User->>Web: Start checkout
    Web->>Gateway: Request payment order
    Gateway->>Ops: Forward authenticated request
    Ops->>Booking: Fetch trusted payment details
    Ops->>Pay: Create order
    Pay-->>Web: Checkout via provider
    Web->>Ops: Submit payment verification via gateway
    Ops->>Pay: Validate payment
    Ops->>Booking: Settle verified payment
```

Split payments add a room and individual contributions. Expired rooms are swept by a signed scheduled job; refunds are tracked and retried. Successful provider calls and the complete deployed payment/refund journey remain to be verified in test mode.

## Engineering decisions

| Challenge | Design response |
| --- | --- |
| Two people select the same seat | Booking owns atomic holds and the authoritative state; tests exercise concurrent requests. |
| Friends need an exact split | Shared helpers work in whole rupees, assigning any remainder to the leader in slot 0. |
| Seat maps go stale | Booking publishes changes through Redis; authenticated Socket.IO rooms deliver updates and support resynchronization. |
| Payment callbacks can repeat | Provider verification, internal trust boundaries and idempotency are part of the integration design. |
| Scheduled work may need retries | A signed QStash sweep coordinates expiry and retryable refund processing. |

## Reality check

| Area | Current position |
| --- | --- |
| Booking & split pay | Automated race, expiry and refund-handling checks exist; full deployed flows still need verification. |
| Payments | Test order creation has been exercised; a complete test payment and real provider refund have not been verified. |
| Ticket cancellation | Cancellation and refund queuing are implemented and tested locally, including individual split participants; real provider refund processing remains unverified. |
| QR check-in | Check-in components exist; end-to-end camera use needs repair and real-device verification. |
| AI & support | The deployed concierge has returned an unavailable message; application-wide assistance and support delivery need work. |
| Experience & roles | Customer/organizer differentiation, navigation and the broader product experience need improvement. |

## Shared contracts package

The package exports Zod schemas and TypeScript types used across services, plus pure split helpers. Schemas are an integration boundary: changes should be coordinated with all consumers and verified against running services.

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Use Node 22 and the pnpm version pinned in `package.json`. GitHub Actions runs checks per repository. Secrets belong in the relevant hosting provider or repository settings, never in source control.

---
[TicketPlus architecture & repositories](https://github.com/jagankumarpatra/TicketPlus) · [Master specification (PDF)](https://github.com/jagankumarpatra/TicketPlus/blob/main/docs/TicketPlus_Project1_Master_Specification_v4.pdf) · [Deployment guide](https://github.com/jagankumarpatra/ticketplus-web/blob/main/docs/deployment.md)
