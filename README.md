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
```


## Customizing Content Before the Event

1. **Team Names & Feedback Questions:** Edit `src/config/nexpo.ts` to replace placeholder names (`Team 1`–`Team 10`) with official team names or update the feedback prompts.
2. **Final Robot Artwork:** Drop the final mascot asset into `public/` (e.g., `public/robot.png`) and replace `<RobotMascot />` in `src/app/page.tsx` and `src/app/live/page.tsx`.
3. Push changes to `main`—Vercel will rebuild and deploy automatically within ~30 seconds.

---

## Local Development Setup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/nexpo-neppi.git
   cd nexpo-neppi
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env.local` file in the project root:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
   ADMIN_PASSWORD=your_chosen_admin_password
   ```
   *(Add the exact same three variables in Vercel under **Project Settings → Environment Variables**.)*

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` for the ballot, `http://localhost:3000/live` for the hall monitor, and `http://localhost:3000/admin` for the control panel.

---

## Database Schema (Supabase SQL)

```sql
CREATE TABLE votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  fancy_design TEXT NOT NULL,
  clever_engineering TEXT NOT NULL,
  bold_marketing TEXT NOT NULL,
  voter_token TEXT UNIQUE NOT NULL
);

CREATE TABLE feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  rating_q1 INT NOT NULL CHECK (rating_q1 BETWEEN 1 AND 5),
  rating_q2 INT CHECK (rating_q2 BETWEEN 1 AND 5),
  text_q1 TEXT NOT NULL,
  text_q2 TEXT
);

CREATE TABLE event_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_voting_open BOOLEAN DEFAULT false NOT NULL
);

INSERT INTO event_settings (id, is_voting_open) VALUES (1, false);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_settings ENABLE ROW LEVEL SECURITY;
```

---

## Event-Day Runbook

1. **Before Doors Open:** Log into `/admin`, click **Reset All Ballots & Feedback → Yes, Wipe All** to clear any rehearsal data, and verify status reads `STATUS: CLOSED`.
2. **Hall Screens:** Open `/live` in full-screen mode (`F11` / `Cmd + Ctrl + F`) on the TUAS display monitors.
3. **Kickoff:** Click **Open Voting for Event** in `/admin` to unlock ballots for visitors.
4. **Award Ceremony:** Click **Close Voting Now** in `/admin` to freeze incoming votes, read off the category winners from the leaderboard, and click **Download CSV** to archive visitor feedback.
