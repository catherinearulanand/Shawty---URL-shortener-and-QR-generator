Shawty — URL Shortener & QR Generator

--------------------------------------------------------------------------------------------------------------------------------------------------------------------

Shawty is a high-performance URL shortening and real-time link intelligence engine built with Node.js, Express.js, React, and Vite.

The project focuses on fast hot-path redirects, lightweight in-memory caching, asynchronous analytics processing, threat detection, A/B testing, password-protected links, and QR code generation — wrapped in a glossy dark-mode interface.

✨ Features

🔗 URL Shortening — Create compact Base62 short links.

⚡ Low-Latency Redirects — Hot-path redirects are served from an in-memory L1 cache.

🛡️ Threat Detection — Screens hostnames and phishing-related keywords before shortening and through a dedicated endpoint.

📊 Real-Time Analytics — Track click activity, device breakdown, country statistics, and live events.

🧪 A/B Split Testing — Dynamically distribute traffic between variants from 10%–90%.

🔐 Password Shield — Supports protected links with client-side and server-side validation.

📱 QR Code Generation — Generate high-resolution QR images with customizable foreground and background colors.

📈 Latency Benchmarking — Includes a benchmark endpoint for measuring lookup performance.

🎨 Glossy Navy UI — Dark glassmorphism interface with responsive layouts and micro-interactions.

🌌 Canvas Particle Animation — Native HTML5 Canvas-based background animation.

🔊 Web Audio Feedback — Lightweight synthesized interaction sounds using the Web Audio API.

🏗️ Architecture

                    ┌──────────────────────────────┐
                    │          Client UI            │
                    │ React / HTML / CSS / Canvas  │
                    └──────────────┬───────────────┘
                                   │
                              HTTP / API
                                   │
                    ┌──────────────▼───────────────┐
                    │       Express.js API          │
                    │        Gateway / Router       │
                    └──────┬────────┬────────┬─────┘
                           │        │        │
                    ┌──────▼───┐ ┌──▼──────┐ ┌▼────────────────┐
                    │  Threat  │ │ L1 Cache │ │ Async Background│
                    │  Engine  │ │ Map/Set  │ │     Worker      │
                    └──────────┘ └────┬─────┘ └────────┬────────┘
                                      │                │
                                      └───────┬────────┘
                                              ▼
                                      Click Events Store

Redirect Hot Path

Redirect requests use the in-memory L1 cache so that the HTTP 302 response can be dispatched without waiting for analytics processing.

Analytics events are offloaded asynchronously using setImmediate() to keep the redirect path lightweight.

🧰 Technology Stack

Layer

Technology

Runtime

Node.js (ES Modules)

Backend

Express.js v4

Frontend

React, HTML5, CSS

Build Tool

Vite

L1 Cache

JavaScript Map

Background Processing

setImmediate()

QR Generation

qrcode npm module

User-Agent Parsing

useragent npm module

Animation

HTML5 Canvas API

Audio

Web Audio API

🔢 Short Link Generation

Shawty uses sequential integer IDs converted into compact Base62 strings:

0-9 + a-z + A-Z

This provides deterministic short codes without relying on hashing or database collision retries.

🔌 API Endpoints

Endpoint

Method

Purpose

/api/shorten

POST

Creates a short link; supports custom aliases, passwords, and A/B variants

/:code

GET

Hot-path redirect for a short code

/api/links

GET

Lists active in-memory links and click counts

/api/:code/analytics

GET

Returns analytics including time series, devices, countries, and live events

/api/:code/qr

GET

Generates a high-resolution QR image

/api/benchmark

GET

Runs 1,000 lookup iterations and returns latency metrics

🎨 UI / UX

Shawty follows a Glossy Navy visual system built around:

Deep navy backgrounds

Glassmorphism cards

Cyan and indigo accents

Responsive layouts

Micro-interactions

Reduced-motion support

Native canvas particle animation

Synthesized Web Audio feedback

Typography

Montserrat — primary interface typography

JetBrains Mono — technical metrics, code, and short links

⚡ Performance

The included benchmark specification targets a sub-5 ms redirect SLA.

The documented 1,000-iteration hot-path lookup benchmark reports:

Metric

Result

Target SLA

< 5.0000 ms

Average lookup latency

0.0004 ms

Minimum lookup latency

0.0002 ms

Maximum lookup latency

0.0082 ms

Status

OPTIMAL

These measurements represent the project's documented in-memory lookup benchmark and should not be interpreted as end-to-end production network latency.

🚀 Getting Started

1. Clone the repository

git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <YOUR_PROJECT_DIRECTORY>

2. Install dependencies

npm install

3. Start the project

Use the development/start script defined in package.json.

npm run dev

If your local package.json uses a different script for starting the Express server or Vite frontend, use that script instead.

📁 Project Structure

Shawty/
├── src/
│   ├── components/
│   │   ├── AnalyticsDashboard.jsx
│   │   ├── LatencyBenchmark.jsx
│   │   ├── LinkList.jsx
│   │   ├── Navbar.jsx
│   │   ├── QrModal.jsx
│   │   └── ShortenerForm.jsx
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── server.js
├── package.json
├── package-lock.json
├── vite.config.js
├── .gitignore
└── documentation

⚠️ Current Storage Model

The L1 cache and link store are implemented in memory using JavaScript data structures. This keeps lookups extremely fast, but persistent database storage is not part of the documented architecture.

For a production deployment, persistence, distributed caching, durable analytics storage, authentication, rate limiting, and operational monitoring would be natural areas for further development.

🔭 Future Development

Potential directions include:

Persistent database-backed link storage

Distributed caching

Durable analytics/event storage

Stronger authentication and access control

Rate limiting and abuse prevention

Expanded threat-intelligence sources

Production observability and monitoring

Scalable background job infrastructure

📄 Documentation

Additional project documentation:

Shawty.md

Shawty_BackgroundGuidelines.md

Shawty_Tech_Stack_and_System_Architecture.pdf

👩‍💻 Project

Shawty — URL Shortener & QR Generator

A project exploring high-performance link infrastructure, analytics, threat detection, and an interactive modern web experience.
