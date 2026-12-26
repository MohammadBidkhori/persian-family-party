<div align="center">

# 🎉 Family Party — دورهمی فامیلی

**Real-time, mobile-first, bilingual (Persian RTL & English LTR) multiplayer family party web game designed for 50–100+ concurrent players on a $0/month stack.**

[🇺🇸 English Documentation](#-english) • [🇮🇷 مستندات فارسی](#-persian-documentation)

<br />

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-F59E0B?style=for-the-badge&logo=githubpages&logoColor=white)](https://mohammadbidkhori.github.io/persian-family-party/)
[![React](https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/Cost-$0_%2F_Month-10B981?style=for-the-badge)](https://github.com/MohammadBidkhori/persian-family-party)

<br />

| Route | Purpose | Direct Link |
| :--- | :--- | :--- |
| **`/`** | Player App (Join, Lobby, 7 Games, Podium) | [Open Player App](https://mohammadbidkhori.github.io/persian-family-party/) |
| **`/host`** | Host Controller, Preview/Swap & TV Mode | [Open Host Panel](https://mohammadbidkhori.github.io/persian-family-party/host) |
| **`/admin`** | Supabase Auth Protected Content CRUD | [Open Admin Panel](https://mohammadbidkhori.github.io/persian-family-party/admin) |
| **`/test-connection`** | Mobile REST & Realtime Latency Tester | [Run Diagnostics](https://mohammadbidkhori.github.io/persian-family-party/test-connection) |

</div>

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/player-join.png" alt="Player Join Screen" width="290" /><br />
      <sub><b>Player App (<code>/</code>)</b> — Mobile-first RTL/LTR join screen with 4-digit room code & dynamic families</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/host-panel.png" alt="Host Controller Panel" width="440" /><br />
      <sub><b>Host Panel (<code>/host</code>)</b> — Room creation, editable families, preview/swap & live TV Mode</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/screenshots/admin-panel.png" alt="Admin Content Manager" width="440" /><br />
      <sub><b>Admin Panel (<code>/admin</code>)</b> — Supabase Auth protected CRUD for FA & EN question banks</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/screenshots/connection-test.png" alt="Connection Diagnostics" width="290" /><br />
      <sub><b>Diagnostics (<code>/test-connection</code>)</b> — Pre-party REST & Realtime Broadcast latency check</sub>
    </td>
  </tr>
</table>

---

<a id="-english"></a>
## 🇺🇸 English

### Why This Project Stands Out
**Family Party** is built for real living-room gatherings (ages 8 to 70): zero long typing on phones, large high-contrast touch targets (min `56px`), instant state sync across phones and TV screens, and bulletproof reliability on flaky mobile networks — all deployed on a **100% free tier** architecture.

### Key Engineering Highlights
- **Server-Authoritative State Machine:** All mutations, scoring, turn rotation, and timer validation run inside atomic PostgreSQL `SECURITY DEFINER` RPC functions (`create_room`, `join_room`, `host_advance_state`, `submit_action`, `finalize_round_scores`, `host_get_game_items`).
- **Synchronized UTC Timers (Zero Tick Broadcasts):** The server writes `timer_ends_at` once in UTC; clients compute clock offset via `get_server_time()` and render smooth local countdowns — cutting Realtime message traffic by >98%.
- **Resilient Hybrid Realtime + Auto-Reconnect:** Combines Supabase Realtime **Broadcast** channels with **Postgres Changes**, `visibilitychange` wake-up resync, fallback polling, and `localStorage` session recovery so refreshing or locking a phone never drops a player or loses points.
- **Fair Dual Scoring Engine:** Tracks both individual scores and dynamically computed **Family Average (`AVG`)** scores (rounded to 1 decimal) so a 2-person family and a 5-person family compete on equal footing.
- **Idempotency & Anti-Cheating Rules:** Enforces `UNIQUE (room_id, round_key, player_id)` on submissions, blocks double-scoring per round, and enforces role-based privacy (hidden word for the actor's family in Charades, anti-nepotism voting lock in Stand-Up Joke).
- **Host Next-Question Preview & Controls:** Hosts can preview the upcoming question (and exact answer), shuffle or manually pick any question, adjust the round timer live (`5–180s`), switch room content language (`FA`/`EN`), and toggle a spoiler-free **TV Mode**.
- **Full Bilingual UI (`fa`/`en`) + RTL/LTR:** Instant switching between Persian (RTL with locally bundled **Vazirmatn** fonts — zero external CDN blocking) and English (LTR) with **220+ seeded items** across both languages.
- **Web Audio API Sound Effects:** Zero-asset synthesized bomb tick-tock and buzzer played on the Host device.

### Architecture

```mermaid
flowchart LR
    P["Players (50-100+ Mobile Phones)"] -->|Join & Submit via RPC| SB["Supabase PostgreSQL + RPCs"]
    H["Host Controller / TV Mode"] -->|State Transitions & Preview| SB
    A["Admin Panel (/admin)"] -->|Supabase Auth CRUD| SB
    SB -->|Postgres Changes + Broadcast| RT["Supabase Realtime Channel"]
    RT -->|Instant Sync| P
    RT -->|Instant Sync| H
    GH["GitHub Pages (Static SPA)"] -->|Serves React + Vazirmatn| P
    GH -->|Serves React + Vazirmatn| H
```

### The 7 Party Games

| Stage | Game | Mechanic & Rules | Scoring | Default Timer |
| :---: | :--- | :--- | :--- | :---: |
| **1** | 🎯 **Multiple Choice Quiz** | Math/logic, emoji proverbs & culture (4 high-contrast options) | `+10` base + up to `+5` speed bonus | `10s` (adjustable) |
| **2** | ⚡ **Speed Math** | Server generates a **unique** add/sub/multiply problem per player | `+10` base + up to `+5` speed bonus | `15s` (adjustable) |
| **3** | 📏 **Closest Guess** | Numeric keypad guess; ties share rank via `DENSE_RANK()` | Top 3: `+20` / `+15` / `+10` | `25s` (adjustable) |
| **4** | 🎭 **Smart Charades** | Actor picks difficulty; family can't see word; host approves | Family `+10/20/30` + actor `+5` bonus | `90s` |
| **5** | 💣 **Name Categories** | Oral prompt (letter + topic); **host-approved** (no voting) | `+20` on host approval | `10s` (adjustable) |
| **6** | 😂 **Stand-Up Joke** | Performer tells their own joke aloud; family locked out of voting | `ROUND(AVG(1..5) × 4)` | Host paced |
| **7** | 👀 **Who in This Room...?** | Finale vote over all guests with instant search grid | `+15` for matching the majority | `25s` (adjustable) |

### Tech Stack
- **Frontend:** Vite 6, React 18, TypeScript, Tailwind CSS, React Router, `lucide-react`, `canvas-confetti`, `@fontsource/vazirmatn`
- **Backend:** Supabase (PostgreSQL 17, `SECURITY DEFINER` RPCs, Row Level Security, Realtime Broadcast & Postgres Changes, Auth)
- **CI/CD & Hosting:** GitHub Actions → GitHub Pages (with SPA `404.html` fallback), Cloudflare Pages ready (`public/_redirects`)

### Capacity on Free Tier ($0/month)
- **Recommended Concurrent Players:** **50–100 players** smoothly in one party.
- **Hard Realtime Ceiling:** ~200 concurrent connections on Supabase Free Tier.
- **Bandwidth & Messages:** Static bundle is ~700 KB (GitHub Pages allows 100 GB/month); a 2-hour 50-player party uses **<1%** of Supabase's 2M free monthly Realtime messages.

### Project Structure

```text
├── .github/workflows/deploy.yml   # Automated GitHub Pages CI/CD
├── docs/screenshots/              # Live app screenshots
├── public/_redirects              # SPA routing fallback (Cloudflare Pages)
├── supabase/
│   ├── schema.sql                 # Idempotent DB schema, RLS, RPCs & default seeds
│   └── seed_yalda.sql             # 97-item Yalda Night Persian content bank
└── src/
    ├── components/                # TimerBar, LeaderboardView, PodiumView, LanguageToggle, Badges
    ├── games/                     # 7 modular game components (Game1..Game7)
    ├── hooks/                     # useRoomRealtime, useServerTime, useCountdown
    ├── lib/                       # supabase, i18n, persian catalog, scoring, storage, Web Audio sound
    ├── pages/                     # PlayerPage, HostPage, AdminPage, TestConnectionPage
    └── types/game.ts              # Complete TypeScript domain models
```

### Quick Start (Local Development)

```bash
# 1. Clone the repository
git clone https://github.com/MohammadBidkhori/persian-family-party.git
cd persian-family-party

# 2. Configure environment variables
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# 3. Install dependencies & run
npm install
npm run dev
```

Apply `supabase/schema.sql` in your Supabase SQL Editor (and optionally `supabase/seed_yalda.sql`), create an admin user under **Authentication → Users** for `/admin`, and you're ready to play!

---

<a id="-persian-documentation"></a>
<div dir="rtl">

## 🇮🇷 مستندات فارسی

### معرفی پروژه
**دورهمی فامیلی** یک بازی وب چندنفره، زنده (Real-time) و موبایل‌محور است که برای دورهمی‌های واقعی خانوادگی (سنین ۸ تا ۷۰ سال) و تا **۵۰ تا ۱۰۰ بازیکن هم‌زمان** روی یک زیرساخت **کاملاً رایگان** طراحی و پیاده‌سازی شده است.

- **لینک نسخه زنده (بازیکن):** https://mohammadbidkhori.github.io/persian-family-party/
- **پنل میزبان:** https://mohammadbidkhori.github.io/persian-family-party/host
- **پنل مدیریت سوالات:** https://mohammadbidkhori.github.io/persian-family-party/admin
- **تست اتصال و تاخیر:** https://mohammadbidkhori.github.io/persian-family-party/test-connection

### ویژگی‌های فنی برجسته
- **معماری Server-Authoritative:** تمام تغییر وضعیت‌ها، چرخش نوبت، اعتبارسنجی زمان و امتیازدهی به‌صورت اتمیک داخل توابع PostgreSQL (`SECURITY DEFINER` RPC) انجام می‌شود.
- **تایمرهای همگام بدون فشار روی شبکه:** سرور فقط زمان پایان (`timer_ends_at`) را ثبت می‌کند و گوشی‌ها با محاسبه‌ی اختلاف ساعت سرور، شمارش معکوس نرم و محلی نمایش می‌دهند (مصرف پیام بسیار ناچیز).
- **اتصال مجدد خودکار (ضد رفرش و قفل گوشی):** ترکیب Realtime Broadcast، Postgres Changes، همگام‌سازی مجدد در `visibilitychange` و ذخیره سشن در `localStorage`.
- **امتیازدهی منصفانه دوگانه (فردی + میانگین خانواده):** امتیاز هر خانواده به‌صورت پویا از **میانگین (`AVG`)** امتیاز اعضایش محاسبه می‌شود تا یک خانواده ۲ نفره و ۵ نفره کاملاً منصفانه رقابت کنند.
- **پشتیبانی کامل دوزبانه (فارسی RTL / انگلیسی LTR):** تغییر آنی زبان رابط کاربری و زبان سوالات اتاق، به همراه **فونت محلی Vazirmatn** بدون نیاز به CDN خارجی و بیش از ۲۲۰ سوال آماده فارسی و انگلیسی.
- **کنترل کامل میزبان:** پیش‌نمایش سوال بعدی همراه با جواب صحیح (مخفی در حالت تلویزیون)، تعویض تصادفی یا انتخاب دستی سوال، تنظیم زنده تایمر هر مرحله (`۵` تا `۱۸۰` ثانیه)، کنترل نوبت‌ها و صدای تیک‌تاک بمب با Web Audio API.
- **ضد تقلب و Idempotency:** جلوگیری از ثبت رأی تکراری با قید یکتای دیتابیس، مخفی‌سازی کلمه پانتومیم برای خانواده بازیگر، و قفل رأی‌دهی خانواده اجراکننده در بازی جوک.

### مراحل ۷ بازی

| مرحله | نام بازی | نحوه اجرا | امتیازدهی | زمان پیش‌فرض |
| :---: | :--- | :--- | :--- | :---: |
| **۱** | 🎯 **مسابقه‌ی چهارگزینه‌ای** | ریاضی/هوش، ضرب‌المثل ایموجی و نوستالژی با ۴ دکمه رنگی | `+۱۰` پایه + تا `+۵` جایزه سرعت | `۱۰` ثانیه (قابل تنظیم) |
| **۲** | ⚡ **ریاضی سرعتی** | تولید مسئله‌ی **متفاوت** برای هر بازیکن (جمع، تفریق، ضرب ساده) | `+۱۰` پایه + تا `+۵` جایزه سرعت | `۱۵` ثانیه (قابل تنظیم) |
| **۳** | 📏 **نزدیک‌ترین حدس** | حدس عددی با پشتیبانی از تساوی (`DENSE_RANK`) | ۳ نفر اول: `+۲۰` / `+۱۵` / `+۱۰` | `۲۵` ثانیه (قابل تنظیم) |
| **۴** | 🎭 **پانتومیم هوشمند** | انتخاب سطح سختی؛ کلمه برای خانواده پنهان؛ تأیید فقط با میزبان | خانواده `+۱۰/۲۰/۳۰` + بازیگر `+۵` | `۹۰` ثانیه |
| **۵** | 💣 **اسم فامیل** | حرف و موضوع شفاهی همراه با صدای بمب؛ **تأیید فقط با میزبان** | `+۲۰` با تأیید میزبان | `۱۰` ثانیه (قابل تنظیم) |
| **۶** | 😂 **جوک** | تعریف جوک آزاد؛ خانواده خود اجراکننده حق رأی ندارند | `ROUND(AVG(1..5) × 4)` | با کنترل میزبان |
| **۷** | 👀 **کی توی این جمع...؟** | رأی‌گیری فینال با جستجوی سریع میان مهمانان | `+۱۵` برای هم‌نظری با اکثریت | `۲۵` ثانیه (قابل تنظیم) |

### ظرفیت پلن کاملاً رایگان
- **ظرفیت پیشنهادی:** ۵۰ تا ۱۰۰ بازیکن هم‌زمان بدون لگ و افت سرعت.
- **سقف فنی:** حدود ۲۰۰ اتصال هم‌زمان Realtime در پلن رایگان Supabase.
- **نکته قبل از مهمانی:** در پلن رایگان Supabase، پروژه‌ای که ۷ روز هیچ بازدیدی نداشته باشد موقتاً Pause می‌شود؛ کافی است چند ساعت قبل از مهمانی صفحه `/test-connection` را باز کنید.

### راه‌اندازی محلی
```bash
git clone https://github.com/MohammadBidkhori/persian-family-party.git
cd persian-family-party
cp .env.example .env
# مقادیر VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY را وارد کنید
npm install
npm run dev
```

</div>

---

<div align="center">

### 👨‍💻 Author

Built with ❤️ by **[Mohammad Bidkhori](https://github.com/MohammadBidkhori)**

If you enjoyed this project, give it a ⭐ on GitHub!

</div>
