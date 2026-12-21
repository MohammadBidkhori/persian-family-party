# دورهمی فامیلی (Persian Family Party Multiplayer App)

A mobile-first, RTL (`dir="rtl"`, `lang="fa"`) real-time multiplayer family party web app built for up to **50 concurrent players** on a **100% free tier** stack (Vite + React + TypeScript + Tailwind CSS + Supabase + Cloudflare Pages).

## Features
- **6 Party Games:**
  1. مسابقه‌ی چهارگزینه‌ای (Mixed Quiz — Math/Logic, Emoji Proverbs, Iranian Nostalgia)
  2. نزدیک‌ترین حدس (Closest Numeric Guess)
  3. پانتومیم هوشمند (Smart Pantomime with role-based word visibility)
  4. بمب اسم‌فامیل شفاهی (Oral Esm-Famil Bomb with Web Audio API tick-tock & live voting)
  5. جوک شانسی با امتیازدهی استیکری (Lucky Joke with anti-nepotism family voting lock)
  6. کی توی این جمع...؟ (Who in This Room...? finale)
- **Fair Dual Scoring:** Individual scores + dynamic Family Average (`AVG`) so smaller and larger families compete fairly.
- **Server-Authoritative State Machine:** Atomic `SECURITY DEFINER` PostgreSQL RPCs, UTC synchronized timers, idempotent submissions, and auto-reconnect via `localStorage`.
- **Routes:**
  - `/` — Player App (join, lobby, 6 games, leaderboard, podium)
  - `/host` — Host Controller (room creation, family management, TV Mode toggle, sound toggle)
  - `/admin` — Content Management Panel (Supabase Auth protected CRUD + one-click Persian seed import)
  - `/test-connection` — Mobile network REST & Realtime latency diagnostics

---

## 1. Supabase Setup (Free Tier)
1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](supabase/schema.sql), and click **Run**.
   - This creates all tables (`rooms`, `families`, `players`, `game_items`, `submissions`), indexes, RLS policies, Realtime publication, all RPC functions, and inserts **68 Persian seed items** across all 6 games.
3. To enable the `/admin` panel, go to **Authentication → Users → Add User** and create an email/password admin account.
4. Copy your **Project URL** and **Anon Key** from **Project Settings → API**.

---

## 2. Local Development
1. Copy `.env.example` to `.env` and fill in your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
   *(On Windows PowerShell with restricted script execution policy, use `npm.cmd install` and `npm.cmd run dev`.)*

---

## 3. Production Build & Free Deployment (Cloudflare Pages)
1. Verify the production build locally:
   ```bash
   npm run build
   ```
   This outputs a pure static site to `dist/` with locally bundled Vazirmatn fonts (`@fontsource/vazirmatn`) and `dist/_redirects` for SPA routing.
2. Push the repository to GitHub/GitLab.
3. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy and open `/test-connection` on a mobile phone before the party to verify latency.
