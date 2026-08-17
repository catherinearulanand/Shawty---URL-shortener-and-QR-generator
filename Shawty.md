# Shawty — Frontend Design & UX Guideline

> Companion spec to `bitly-clone-architecture-guideline.md`. This file defines the **visual system, layout, motion, sound, and component behavior** for the client app, written for an AI coding agent to implement directly.
>
> Note on originality: "similar to Bitly's main page" is interpreted as *the same functional layout pattern* (hero + URL input + shorten CTA) common to every link-shortener product — not a pixel copy of Bitly's copyrighted branding or assets. Everything below is an original visual identity for a product named **Shawty**.

---

## 1. Design Tokens

### 1.1 Color — "Glossy Navy" palette

| Token | Hex | Use |
|---|---|---|
| `--bg-void` | `#050B1E` | Base page background (deepest layer) |
| `--bg-navy-1` | `#0B1638` | Gradient midpoint |
| `--bg-navy-2` | `#16295C` | Gradient upper stop, glossy sheen zone |
| `--accent-glow` | `#5B8CFF` | Primary interactive glow (buttons, links, focus rings) |
| `--accent-glow-soft` | `#8FB3FF` | Hover states, secondary glow |
| `--glass-border` | `rgba(255,255,255,0.08)` | Card edges (glassmorphism) |
| `--text-primary` | `#FFFFFF` | Body/heading text (never bold, see typography) |
| `--text-muted` | `rgba(255,255,255,0.55)` | Secondary/caption text |
| `--chart-light-1..5` | `#BFD7FF, #CDEBFF, #D8FFF3, #E4D9FF, #FFE3EF` | Light pastel gradient stops reserved **only** for analytics graphs (deliberate contrast against the dark shell — see §5) |

**Background gradient (page shell):**
```css
background: radial-gradient(120% 120% at 15% 0%, var(--bg-navy-2) 0%, var(--bg-navy-1) 45%, var(--bg-void) 100%);
```

Glossy sheen overlay (applied once, behind content, above the base gradient):
```css
background: linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.05) 48%, transparent 66%);
```

### 1.2 Typography

- **Font family:** `Montserrat` (Google Fonts, `font-display: swap`).
- **Weight:** `400` (Regular) everywhere. **Never use 600/700.** Where hierarchy is needed, use size + `letter-spacing` + `color: var(--text-muted)`, not boldness.
- **Color:** `--text-primary` (white) for all headings and body copy; `--text-muted` for captions/labels only.
- **Scale:**
  - Hero headline: `56px / 1.1 / letter-spacing: -0.01em`
  - Section heading: `28px / 1.2`
  - Body: `16px / 1.6`
  - Caption / sidebar label: `13px / letter-spacing: 0.04em / uppercase`
- **Elegance rule:** generous line-height and whitespace substitute for weight — this is how the "elegant, not bold" feel is achieved without looking thin/weak.

### 1.3 Glassmorphism card style (applies to all panels: shorten box, sidebar, chart cards)

```css
background: rgba(255, 255, 255, 0.04);
border: 1px solid var(--glass-border);
border-radius: 20px;
backdrop-filter: blur(18px);
box-shadow: 0 8px 32px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.06);
```

---

## 2. Layout

### 2.1 Overall shell

```
┌──────────┬──────────────────────────────────────────────┐
│          │  Hero: headline + URL input + Shorten CTA     │
│ SIDEBAR  │  (glass card, floating over gradient bg)       │
│  (fixed) │                                                │
│          │  ── result card (short URL, copy, QR toggle) ──│
│  logo    │                                                │
│  ────    │  Below fold: feature highlights (3 cols)       │
│  nav     │                                                │
│  items   │                                                │
│          │                                                │
└──────────┴──────────────────────────────────────────────┘
   ↑ character-rain background animation runs behind BOTH columns, full viewport, z-index below all cards
```

### 2.2 Sidebar spec

- **Position:** fixed left, full height, width `240px` (collapses to icon-only `72px` below `1024px` viewport).
- **Top of sidebar:** the **Shawty logo** (wordmark or icon — see §2.3), `48px` height, `24px` top padding, centered horizontally in the sidebar column.
- **Nav items** (in order, each with a Lucide icon + Montserrat 400 label):
  1. Shorten a Link (home/link icon)
  2. My Links (list icon)
  3. QR Codes (qr-code icon)
  4. Analytics (bar-chart icon)
  5. Settings (settings icon)
- **Active state:** left `2px` accent-glow bar + icon/text shift to full white; inactive items sit at `--text-muted`.
- **Hover:** subtle `--accent-glow` background wash at 8% opacity, `150ms ease` transition.
- Sidebar itself uses the glassmorphism card style (§1.3) as a full-height panel, distinguishing it from the animated background behind it.

### 2.3 Logo

- Wordmark: "**shawty**" set in Montserrat 400, lowercase, with the two "y"s tail subtly extended into a small link-chain glyph (ties back to the product's function — a short *link*). Rendered in white with a soft `--accent-glow` drop-shadow (`0 0 12px var(--accent-glow-soft)`), reinforcing the "glossy/futuristic" direction.
- Deliver as an SVG component (`Logo.tsx`) so the glow can be animated (pulse on page load, 1 cycle, then settle — respect `prefers-reduced-motion`).

---

## 3. Signature Element: Base62 Character Rain

This is the one bold, memorable motion element (per design-system restraint: one signature, everything else quiet).

**Concept:** thin streams of characters drawn from the **exact Base62 alphabet used by the backend's short-code generator** (`0-9a-zA-Z`) drift left → right in slightly wavy sine-wave paths across the full background, behind all content. This isn't decoration for its own sake — it's a direct visual echo of "this product is made of short codes."

**Implementation guidance:**
- Render on a single `<canvas>` element, `position: fixed; inset: 0; z-index: 0;`, full viewport, behind the gradient-sheen layer or blended with it via `mix-blend-mode: screen`.
- Spawn ~40–60 particles, each holding: a random Base62 char, a horizontal speed (`0.3–0.8px/frame`), a vertical sine offset (`amplitude 8–16px`, randomized phase/frequency per particle) so motion reads as "slightly wavy," not a straight line.
- Color: white at low opacity (`rgba(255,255,255,0.10–0.18)`), Montserrat font, `12–20px` randomized size, so it stays strictly a background texture and never competes with foreground text contrast.
- Particles that exit right re-spawn from the left edge at a new random vertical position (infinite loop, no visible seams).
- Cap the animation loop to `requestAnimationFrame`; pause it entirely (via `IntersectionObserver`/`document.visibilitychange`) when the tab is backgrounded, to protect battery/CPU.
- **Accessibility:** wrap the whole canvas mount in a `prefers-reduced-motion: reduce` check — when set, render a single static, very-low-opacity frame of scattered characters instead of animating.

```ts
// pseudo-structure
type Particle = { char: string; x: number; baseY: number; amp: number; freq: number; phase: number; speed: number; size: number };
function tick(particles: Particle[], t: number) {
  for (const p of particles) {
    p.x += p.speed;
    const y = p.baseY + Math.sin(t * p.freq + p.phase) * p.amp;
    drawChar(p.char, p.x, y, p.size);
    if (p.x > viewportWidth + 20) { p.x = -20; p.baseY = randomY(); }
  }
}
```

---

## 4. Sound

- **Trigger:** short "click" sound on primary interactive actions — Shorten button, Copy short URL, nav item switch. Keep it to **one** consistent sound so it reads as a UI signature, not noise.
- **Asset:** user-supplied file, placed at `/web/public/sounds/click.mp3` (also provide a `.ogg` fallback if the source allows re-encoding, for broader browser support).
- **Playback:** native `<audio>` via a tiny hook, not a full audio library (no need for Howler at this scope):
```ts
const clickSound = useMemo(() => typeof Audio !== "undefined" ? new Audio("/sounds/click.mp3") : null, []);
const playClick = () => { if (clickSound) { clickSound.currentTime = 0; clickSound.volume = 0.4; clickSound.play().catch(() => {}); } };
```
- Keep volume modest (`~0.4`) so it reads as "professional and elegant," not jarring.
- Respect a mute toggle in Settings — persist the preference (client-side state; do not block on it for v1).
- `.catch(() => {})` guards against browser autoplay-policy rejections before first user gesture.

---

## 5. Analytics Visualization

Per the backend spec (`bitly-clone-architecture-guideline.md §4.5`), the dashboard API already returns three query shapes: clicks-per-day (time series), clicks-by-device, clicks-by-country. No backend schema change is needed to support the chart types below — this section only defines how the frontend renders that existing data.

### 5.1 Deliberate contrast rule

The rest of the app is dark/navy/glossy. Analytics panels intentionally flip to a **light pastel gradient system** (`--chart-light-1..5`) so charts read as bright, legible "data surfaces" floating inside the dark shell — this contrast is a design choice, not an inconsistency. Each chart still sits inside a `--glass-border` card so the transition feels intentional.

### 5.2 Line chart — clicks over time

- Library: Recharts `<AreaChart>` (not a bare line) so the fill can carry the gradient.
- Gradient fill: `linearGradient` from `--chart-light-1` (top, ~70% opacity) fading to transparent at the baseline — classic soft "area glow" look.
- Line stroke: solid `--chart-light-2`, `2px`, rounded caps.
- Axis text: Montserrat 400, `--text-muted`, gridlines at `rgba(255,255,255,0.06)` only (no heavy borders).

### 5.3 Pie chart — device & country breakdown

- Library: Recharts `<PieChart>` with `<Pie>` (use two instances side-by-side or tabbed: one for device split, one for country split — reuses the same component).
- Each slice pulls sequentially from `--chart-light-1..5` so the whole pie reads as one cohesive light gradient family rather than clashing hues.
- Slightly separated slices (`paddingAngle={2}`) with a soft outer glow per slice on hover (`filter: drop-shadow(0 0 6px <slice-color>)`).
- Center label: total click count, Montserrat 400, white, small — reinforces the "elegant" numeric hierarchy from §1.2.
- Legend: horizontal, below the chart, dot + label pattern, `--text-muted` labels.

### 5.4 Bar chart — supplementary, same light-gradient family, used only if device/country lists exceed ~6 categories (pie gets unreadable past that point) — falls back to a horizontal bar sorted descending.

---

## 6. Frontend Tech Additions (extends the main stack table)

| Need | Library | Notes |
|---|---|---|
| Charts | `recharts` | Already specified in backend guideline §2 |
| Icons | `lucide-react` | Sidebar nav + misc UI icons |
| Background canvas animation | Native Canvas API (no extra dep) | See §3 |
| Click sound | Native `<audio>` (no extra dep) | See §4 |
| Font loading | `@fontsource/montserrat` or Google Fonts `<link>` | Load weight 400 only — don't ship unused weights |
| Glass/blur effects | Plain CSS (`backdrop-filter`) | No CSS framework dependency required |

---

## 7. Accessibility & Quality Floor (non-negotiable regardless of visual direction)

- Visible keyboard focus ring on every interactive element, using `--accent-glow` as the ring color (`outline: 2px solid var(--accent-glow); outline-offset: 2px;`) — glossy dark backgrounds are easy to lose focus rings on, so this needs explicit testing.
- `prefers-reduced-motion` disables: the character-rain animation (falls back to a static frame), the logo pulse, and chart entrance animations.
- Contrast check: `--text-muted` (55% white) on `--bg-void` must still clear WCAG AA for caption-sized text — verify against the darkest gradient stop, not the lightest.
- Sidebar collapses to icon-only, not hidden, below `1024px` — never remove primary navigation on smaller viewports.
- Sound is **off by default is not required**, but must be instantly mutable and must never play on page load without a user gesture (autoplay-policy compliant, see §4).

---

## 8. What This File Does *Not* Cover

- Backend endpoints, schemas, and the redirect/analytics pipeline — see `bitly-clone-architecture-guideline.md`.
- Actual copy/microcopy for empty states, errors, and button labels — write these in the interface's own voice (plain, active-voice, no filler) when building each screen; not pre-scripted here.