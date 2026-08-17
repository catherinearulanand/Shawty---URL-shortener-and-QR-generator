# Bitly Clone — System Architecture & Tech Stack Guideline

> Purpose: single source-of-truth spec for an AI coding agent (or human dev) to implement the full system. Optimized for correctness, low redirect latency, and horizontal scalability.

---

## 1. Feature Scope

| # | Feature | Priority |
|---|---------|----------|
| 1 | Link shortening (long → short URL) | Core |
| 2 | Custom alias with guaranteed global uniqueness | Core |
| 3 | Redirect (short → long, high QPS path) | Core |
| 4 | QR code generation for any short link (owner-gated) | Core |
| 5 | Link analytics: click timestamp, geo, device/browser, time-series graph | Core |

---

## 2. Tech Stack (final decisions)

| Layer | Choice | Why |
|---|---|---|
| Language | **Go** | Free, BSD-style license, high concurrency, low-latency HTTP, single static binary deploys |
| API router | `chi` (or stdlib `net/http`) | Lightweight, idiomatic |
| Primary DB (links, users) | **PostgreSQL** | ACID, `UNIQUE` constraint = free collision guard |
| DB driver | `pgx` or `sqlx` | Performance + ergonomics |
| Cache | **Redis** (`go-redis/redis/v9`) | Sub-ms redirect lookups, TTL eviction |
| Async messaging | **NSQ** (`nsqio/go-nsq`) | Built by Bitly's own team for exactly this workload (click event streaming); BSD-licensed, public, no vendor lock-in |
| Analytics store | **ClickHouse** (`ClickHouse/clickhouse-go`) | Columnar, built for `GROUP BY` / time-bucket aggregation queries at scale |
| Auth | JWT (`golang-jwt/jwt/v5`) | Stateless, gates QR + link ownership |
| QR generation | `skip2/go-qrcode` | Pure Go, no external deps, PNG/SVG on the fly |
| UA parsing | `mssola/user_agent` | Device/browser/OS extraction |
| IP geolocation | `oschwald/geoip2-golang` + MaxMind GeoLite2 (free tier) | Local DB lookup, no external API call = no added redirect latency |
| Dashboard frontend | React + Recharts | Click-over-time line chart, device/country bar & pie breakdowns |
| ID strategy | Postgres `BIGSERIAL` → Base62 encode | Uniqueness enforced by DB itself; no Bloom filter needed at this scale |

**Everything above is free/open-source and safe for commercial or personal use.**

---

## 3. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client
        U[User Browser]
    end

    subgraph API_Layer["API Service (Go)"]
        Shorten[POST /shorten]
        Redirect[GET /:code]
        QR[GET /:code/qr]
        Dash[GET /:code/analytics]
    end

    PG[(PostgreSQL\nlinks table)]
    RD[(Redis\nshort_code cache)]
    NSQ[[NSQ Topic: clicks]]
    Consumer[Analytics Consumer\nGo binary]
    CH[(ClickHouse\nclicks table)]
    React[React Dashboard]

    U -->|shorten request| Shorten --> PG
    U -->|GET short link| Redirect
    Redirect -->|1. check cache| RD
    Redirect -->|2. miss → query + populate| PG
    Redirect -->|3. redirect immediately| U
    Redirect -.->|4. async publish, non-blocking| NSQ
    NSQ --> Consumer --> CH
    U -->|request QR| QR
    React --> Dash --> CH
```

**Golden rule:** the redirect response to the user must never wait on analytics logging. Click-event publishing to NSQ happens *after* `http.Redirect` is written, fire-and-forget.

---

## 4. Feature-by-Feature Spec

### 4.1 Link Shortening

- **ID generation:** insert row into Postgres → get `BIGSERIAL id` → Base62-encode (`0-9a-zA-Z`) into a 6–7 char `short_code`.
- No Bloom filter required — Postgres autoincrement + unique index is already collision-proof at any realistic scale.

**Schema:**
```sql
CREATE TABLE links (
  id BIGSERIAL PRIMARY KEY,
  short_code VARCHAR(10) UNIQUE NOT NULL,
  long_url TEXT NOT NULL,
  user_id BIGINT,
  is_custom_alias BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX idx_short_code ON links(short_code);
```

**Endpoint:** `POST /api/shorten`
```json
// request
{ "long_url": "https://example.com/very/long/path", "custom_alias": null, "expires_at": null }
// response
{ "short_code": "aZ3kD1", "short_url": "https://sho.rt/aZ3kD1" }
```

### 4.2 Custom Alias (guaranteed uniqueness)

- Same `links` table, same `UNIQUE` constraint.
- **Do not** pre-check with a `SELECT` then `INSERT` — this creates a race condition (two users can pass the check simultaneously).
- Instead: attempt the `INSERT` directly, catch Postgres error code `23505` (unique_violation), return `409 Conflict` with a clear "alias taken" message.

### 4.3 Redirect (hot path)

**Flow:**
1. `GET /{code}` hits the API.
2. Check Redis: `GET short:{code}`.
   - **Hit:** `http.Redirect(w, r, longURL, http.StatusFound)` immediately.
   - **Miss:** query Postgres → `SET short:{code} <long_url> EX <ttl>` → then redirect.
3. **After** the redirect is written, asynchronously publish a click event to NSQ (goroutine, non-blocking).

Use `302 Found` (not `301`) so link owners can later edit the destination and analytics keep capturing every click (a `301` gets cached by browsers and analytics stop firing).

**Click event payload (published to NSQ topic `clicks`):**
```json
{ "short_code": "aZ3kD1", "timestamp": "2026-08-07T10:00:00Z", "ip": "203.0.113.5", "user_agent": "...", "referrer": "https://twitter.com" }
```

### 4.4 QR Code Generation

- **Endpoint:** `GET /{code}/qr` — protected by JWT, only the link's `user_id` can call it.
- Generate on-demand with `go-qrcode` from the full short URL string; return PNG (or SVG) directly. No need to persist the image — it's cheap to regenerate.

### 4.5 Link Analytics

**Pipeline:**
1. Redirect service publishes click event → NSQ topic `clicks`.
2. A **separate Go consumer binary** subscribes to that topic:
   - Parses `user_agent` → device/browser/OS via `mssola/user_agent`.
   - Resolves rough country/city from `ip` via `geoip2-golang` + local GeoLite2 DB (no network call).
   - Writes the enriched row into ClickHouse.

**ClickHouse schema:**
```sql
CREATE TABLE clicks (
  short_code String,
  clicked_at DateTime,
  country String,
  device String,
  browser String,
  referrer String
) ENGINE = MergeTree()
ORDER BY (short_code, clicked_at);
```

**Dashboard API:** `GET /api/{code}/analytics?range=30d`
- Query pattern: `SELECT toDate(clicked_at) AS day, count() FROM clicks WHERE short_code = ? GROUP BY day ORDER BY day`
- Also expose device/browser/country breakdowns (`GROUP BY device`, `GROUP BY country`).
- Frontend renders: line chart (clicks over time), bar/pie chart (device + country split) via Recharts.

---

## 5. Non-Functional Guidelines

- **Redirect latency budget:** target < 20ms on cache hit. Never add a synchronous call (NSQ publish, geo lookup, UA parse) to the redirect critical path.
- **Idempotency:** the shorten endpoint should accept an optional `Idempotency-Key` header to avoid duplicate rows on client retries.
- **Rate limiting:** apply per-IP/per-user rate limits on `POST /shorten` to reduce abuse potential (spam/phishing link generation) — validate `long_url` isn't malformed before insert.
- **Config:** all service URLs (Postgres DSN, Redis addr, NSQ nsqd/lookupd addr, ClickHouse DSN) via env vars, never hardcoded.
- **Services to run separately:** (1) API/redirect service, (2) analytics consumer, (3) nsqd + nsqlookupd, (4) Postgres, (5) Redis, (6) ClickHouse, (7) React dashboard (static build served separately or via CDN).
- **Static frontend assets:** logo SVG and the click-sound file are static, served from the React app's own `public/` folder (CDN/static-hosted alongside the built dashboard) — no new backend service or DB table needed. See `shawty-frontend-design-guideline.md` for the full visual/UX spec; it consumes the existing `GET /api/{code}/analytics` response as-is (device/country breakdowns already cover the pie-chart requirement — no schema change).

---

## 6. Suggested Repo Structure

```
/cmd
  /api          → shorten + redirect + qr HTTP handlers (main.go)
  /consumer     → NSQ analytics consumer (main.go)
/internal
  /links        → link CRUD, base62 encode, alias logic
  /cache        → redis client wrapper
  /events       → NSQ publish/subscribe helpers
  /analytics    → clickhouse queries
  /geo          → geoip2 wrapper
  /auth         → JWT middleware
/web            → React dashboard (Recharts)
  /public
    /sounds     → click.mp3 (user-supplied UI click sound)
    logo.svg    → Shawty wordmark/icon
/migrations     → Postgres + ClickHouse schema files
```

---

## 7. What's Confirmed vs. Assumed (transparency note)

- **Confirmed:** Go and NSQ were built/used by Bitly's own engineering team publicly (NSQ is Bitly's open-source creation for exactly this click-event use case).
- **Not confirmed:** Bitly's actual production stack per-page (their internal DB choices, whether they use MySQL/MongoDB, etc. isn't publicly documented in detail). This guideline is a *best-practice reconstruction*, not a claim about Bitly's real internals — treat it as an original design inspired by common patterns, not a reverse-engineered copy.