# NEXPO 2026 — NEPPI Event Voting & Feedback Platform

A retro-futuristic, mobile-first web application built for **NEPPI's NEXPO** exhibition at TUAS. Attendees and passersby scan a QR code to cast anonymous votes across three award categories and submit event feedback in a single scroll, while organizers manage ballot access and live results from a protected admin dashboard.

---

## Key Features

* **Anonymous Mobile Ballot (`/`)**
  * **3 Award Categories:** *Fancy Design*, *Clever Engineering*, and *Bold Marketing* (all 3 required; visitors may vote for the same team across multiple categories).
  * **Combined Event Feedback:** Mix of required and optional `1–5` rating scales and open-ended Q&A prompts.
  * **Duplicate Prevention:** Uses a browser `localStorage` lock paired with a unique `voter_token` enforced at the database level—zero login friction for passersby while blocking accidental repeat submissions.
  * **Standby Lock:** Defaults to a closed standby screen before kickoff and locks immediately once voting ends.

* **TUAS Exhibition Hall Display (`/live`)**
  * Full-screen retro-futuristic monitor view displaying a real-time **Total Ballots Transmitted** counter (auto-syncing every 5 seconds) and a dynamic SVG QR code.
  * Keeps team standings completely hidden until the live award ceremony.

* **Organizer Control Center (`/admin`)**
  * Protected by `ADMIN_PASSWORD` via server-side API headers.
  * **Live Vote Tallies:** Ranked vote counts and percentages per category.
  * **Manual Voting Switch:** One-click toggle to open voting at the start of NEXPO and freeze ballots the moment voting closes.
  * **Feedback CSV Export:** Download all visitor ratings and text responses as a `.csv` file.
  * **Rehearsal & Reset Tools:** Built-in *Clear My Browser Vote Lock* button and a two-step *Reset All Ballots & Feedback* wipe control for pre-event dry runs.

---

## Tech Stack & Design System

* **Framework:** Next.js 16 (App Router, TypeScript)
* **Styling:** Tailwind CSS (`Space Grotesk` + `JetBrains Mono`)
* **Database:** Supabase (PostgreSQL with Row Level Security enabled; queried strictly server-side via `service_role`)
* **Hosting:** Vercel
* **Utilities:** `lucide-react`, `qrcode.react`

### Retro-Futurism Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| Deep Space Navy | `#0E1118` | Primary background canvas |
| Slate Metal | `#2B3741` | Cards, containers, input borders |
| Electric Cyan | `#12D3F5` | Headers, section tags, rating controls |
| Acid Lime | `#B5EC16` | Selected team pills, primary CTAs, live counters |
| Crisp Off-White | `#F2F4F7` | Body text and high-contrast QR backing |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── admin/route.ts    # Protected GET (tallies/feedback), POST (open/close toggle), DELETE (reset)
│   │   ├── status/route.ts   # Public live ballot count & open/closed status
│   │   └── vote/route.ts     # Ballot & feedback validation + Supabase insert
│   ├── admin/page.tsx        # Organizer dashboard & CSV exporter
│   ├── live/page.tsx         # TUAS hall screen with live counter & QR code
│   ├── globals.css           # Theme variables & retro checkerboard utility
│   ├── layout.tsx            # Root layout & Google Fonts
│   └── page.tsx              # Public mobile voting & feedback form
├── components/
│   └── RobotMascot.tsx       # Custom retro-futuristic robot SVG mascot
├── config/
│   └── nexpo.ts              # Editable team names, categories, and feedback questions
└── lib/
    └── supabaseAdmin.ts      # Server-only Supabase client
