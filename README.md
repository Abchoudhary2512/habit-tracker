# Habitly: Habit Tracker

A small, fast daily habit tracker. Add habits, check them off each day, keep your streaks going, and see the last seven days at a glance.

Built with **Next.js 16 (App Router, Cache Components)**, **Clerk** for authentication, and **Supabase (Postgres + Row Level Security)** for data. Every read and write runs on the server, so the browser never talks to the database directly.

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Third-party services](#third-party-services)
- [Architecture](#architecture)
- [Request flows (sequence diagrams)](#request-flows-sequence-diagrams)
- [API surface: how the "API" is called](#api-surface-how-the-api-is-called)
- [Data model](#data-model)
- [Security model](#security-model)
- [Dates, time zones and streaks](#dates-time-zones-and-streaks)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

---

## Features

- **Sign up / sign in** with Clerk (email, social logins, or whatever your Clerk instance enables).
- **Create habits** with a name (1–100 characters) and one of six preset colors.
- **One-tap daily check-in** with an *optimistic* UI: the checkbox, streak and today's dot update instantly, then sync with the server. If the server rejects the change, it rolls back and shows a toast.
- **Streaks 🔥**: consecutive days done. If today isn't checked yet, the streak counts from yesterday, so it doesn't drop to 0 before you've had a chance to check in.
- **Last 7 days** shown as colored dots with tooltips.
- **Daily progress ring** with a "Perfect day 🎉" state.
- **Delete** a habit, with a two-step confirmation. Its logs are removed with it.
- **Light / dark / system theme**, with no flash on load.
- **Time-zone aware**: "today" is the user's local day, not the server's (UTC on Vercel).
- Loading skeletons, an error boundary with retry, and a responsive single-column layout.

---

## Tech stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | **Next.js 16.5** (App Router, Turbopack) | `cacheComponents` + `partialPrefetching` enabled (Partial Prerendering). |
| UI runtime | **React 19.3** | Server Components, Server Actions, `useOptimistic`, `useTransition`. |
| Language | **TypeScript 5** | Strict types; hand-written DB types in `types/habit.ts`. |
| Styling | **Tailwind CSS v4** | Design tokens as CSS variables (oklch) in `app/globals.css`; `dark:` variant driven by a `.dark` class. |
| Components | **shadcn/ui** (style `base-nova`, built on **Base UI**) | Button, Card, Input, Tooltip, Dropdown Menu, Skeleton, Progress, Sonner. |
| Effects | **Aceternity UI** (copied into `components/ui`) | Spotlight, Bento Grid, Text Generate Effect, Glowing Effect. |
| Animation | **motion** (Framer Motion) | Used by the Aceternity components. |
| Theming | **next-themes** | Light / dark / system, `class` strategy. |
| Toasts | **sonner** | Success and error feedback for actions. |
| Icons | **lucide-react** | |
| Font | **Poppins** via `next/font/google` | Downloaded at build time and self-hosted, so the browser never calls Google at runtime. |
| Auth | **Clerk** (`@clerk/nextjs` v7, `@clerk/ui` themes) | Sessions, sign-in/up UI, route protection. |
| Database | **Supabase** (`@supabase/supabase-js` v2) | Postgres + PostgREST + Row Level Security. |

---

## Third-party services

| Service | Used for | Where in code | Called from |
|---|---|---|---|
| **Clerk** | User accounts, sessions, hosted sign-in/up UI components, the user menu (`<UserButton>`), and issuing the session JWT that Supabase trusts. | `proxy.ts`, `app/layout.tsx` (`<ClerkProvider>`), `app/sign-in`, `app/sign-up`, `components/header.tsx`, `lib/supabase-server.ts` (`auth().getToken()`), `app/dashboard/actions.ts` (`auth()`) | **Browser** (Clerk's frontend API for sign-in and sessions) and **server** (verifying the session cookie, minting tokens). |
| **Supabase** | Postgres database for `habits` and `habit_logs`, exposed through its REST API (PostgREST). Row Level Security restricts every row to its owner. | `lib/supabase-server.ts` (the only client), `app/dashboard/page.tsx`, `app/dashboard/actions.ts` | **Server only.** |
| **Google Fonts** | Poppins font files. | `app/layout.tsx` | **Build time only** (`next/font` self-hosts the files). |
| **Vercel** *(recommended host)* | Hosting, serverless functions, and the Proxy. | — | — |

> Aceternity UI and shadcn/ui are **not runtime services**. Their components are copied into `components/ui/` as source code and bundled with the app.

---

## Architecture

### High-level overview

```mermaid
flowchart LR
    subgraph Browser
        UI["React UI<br/>(Server-rendered HTML + Client Components)"]
        CJS["Clerk JS<br/>(SignIn, SignUp, UserButton)"]
    end

    subgraph Next["Next.js server (Vercel / Node)"]
        PX["proxy.ts<br/>clerkMiddleware"]
        RSC["Server Components<br/>/dashboard page"]
        SA["Server Actions<br/>createHabit · toggleHabit · deleteHabit"]
        SB["lib/supabase-server.ts<br/>createSupabaseServerClient()"]
    end

    subgraph Clerk["Clerk (auth)"]
        CFAPI["Frontend API"]
        CBAPI["Session / JWT issuance"]
    end

    subgraph Supabase["Supabase"]
        REST["PostgREST API<br/>/rest/v1"]
        PG[("Postgres<br/>habits · habit_logs<br/>+ RLS policies")]
    end

    UI -- "HTTP GET pages" --> PX
    UI -- "POST (Server Action)" --> PX
    CJS <-- "sign-in, session refresh" --> CFAPI
    PX --> RSC
    PX --> SA
    RSC --> SB
    SA --> SB
    SB -- "auth().getToken()" --> CBAPI
    SB -- "HTTPS + Bearer Clerk JWT" --> REST
    REST --> PG
```

### Key design decisions

1. **Server-only data access.** There is no browser Supabase client. Pages read data in Server Components; mutations go through Server Actions. Database code never ships to the client.
2. **One Supabase client factory.** `lib/supabase-server.ts` is the only place a client is created. It passes Clerk's session token through Supabase's `accessToken` option, so every query runs as the signed-in user.
3. **Defense in depth.** The Proxy blocks unauthenticated access to `/dashboard`, every Server Action re-checks `auth()`, and Postgres RLS enforces ownership on every row.
4. **Partial Prerendering.** With `cacheComponents`, static parts (layout shell, landing page) are prerendered. Request-time parts (auth state, cookies, "now") stream in behind `<Suspense>` / `loading.tsx`. `await io()` marks the point where the dashboard reads the current time.
5. **Optimistic UI.** `useOptimistic` + `startTransition` give instant feedback; `revalidatePath("/dashboard")` returns fresh server data in the same round-trip.
6. **Actions return results instead of throwing.** Every action returns `{ ok: true } | { ok: false, error }`, so errors show as toasts instead of taking over the page with the error boundary.

### Rendering model per route

| Route | Type | What's static | What streams at request time |
|---|---|---|---|
| `/` | Partial prerender | Entire landing page | Header auth slot (`<Show>` / `<UserButton>`) |
| `/dashboard` | Partial prerender | Layout shell + `loading.tsx` skeleton | Habits, logs, streaks (needs auth + time zone cookie + current time) |
| `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]` | Partial prerender | Page shell + skeleton | Clerk `<SignIn>` / `<SignUp>` (reads the URL) |

### Server vs. client components

| Runs on the server | Runs in the browser (`"use client"`) |
|---|---|
| `app/layout.tsx`, `app/page.tsx`, `app/dashboard/page.tsx`, `components/header.tsx`, `components/progress-ring.tsx`, `app/dashboard/actions.ts` (Server Actions), `proxy.ts` | `habit-card`, `add-habit-form`, `week-dots`, `theme-toggle`, `theme-provider`, `timezone-sync`, `app/dashboard/error.tsx`, Aceternity effects, Clerk UI components |

Client components never touch the database. They only call the three Server Actions.

---

## Request flows (sequence diagrams)

### 1. Sign in and route protection

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant B as Browser
    participant P as proxy.ts (clerkMiddleware)
    participant N as Next.js pages
    participant C as Clerk

    U->>B: Open /dashboard
    B->>P: GET /dashboard
    P->>P: auth.protect() for /dashboard(.*)
    alt No session
        P-->>B: 307 → /sign-in?redirect_url=/dashboard
        B->>N: GET /sign-in
        N-->>B: Page shell + Clerk <SignIn>
        U->>B: Enter credentials
        B->>C: Sign-in request (Clerk Frontend API)
        C-->>B: Session cookie set
        B->>P: GET /dashboard (with session cookie)
    end
    P->>N: Session valid → render /dashboard
    N-->>B: Streamed HTML

    Note over P: Signed-in users visiting "/" are<br/>redirected to /dashboard by the Proxy
```

### 2. Loading the dashboard

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant P as proxy.ts
    participant D as dashboard/page.tsx (Server Component)
    participant S as lib/supabase-server
    participant C as Clerk
    participant DB as Supabase (PostgREST + RLS)

    B->>P: GET /dashboard
    P->>D: Authorized request
    D-->>B: Static shell + loading.tsx skeleton (streamed first)
    D->>D: getUserTimezone() reads "tz" cookie
    D->>D: await io() then getToday(tz) → "YYYY-MM-DD"
    D->>S: createSupabaseServerClient()
    par Parallel queries
        S->>C: auth().getToken()
        C-->>S: Clerk session JWT
        S->>DB: GET habits?archived=eq.false&order=created_at.asc (Bearer JWT)
        DB-->>S: User's habits (RLS-filtered)
    and
        S->>DB: GET habit_logs?date=gte.{today-29}&date=lte.{today}
        DB-->>S: User's logs for the last 30 days
    end
    D->>D: Group logs by habit → Set of dates
    D->>D: Per habit: doneToday, 7-day dots, calculateStreak()
    D-->>B: Stream rendered habit list (replaces skeleton)
```

### 3. Checking off a habit (optimistic toggle)

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant H as HabitCard (client)
    participant A as toggleHabit (Server Action)
    participant C as Clerk
    participant DB as Supabase (RLS)
    participant D as /dashboard (re-render)

    U->>H: Tap checkbox
    H->>H: startTransition → setOptimisticDone(!done)
    Note over H: Checkbox, streak and today's dot<br/>update instantly
    H->>A: POST /dashboard (Next-Action header) toggleHabit(habitId, today)
    A->>C: auth() → userId?
    alt Not signed in / invalid input / future date
        A-->>H: { ok: false, error }
        H->>H: toast.error(...), optimistic state rolls back
    else Valid
        A->>DB: SELECT id FROM habit_logs WHERE habit_id AND date
        alt Log exists
            A->>DB: DELETE habit_logs WHERE id
        else No log
            A->>DB: INSERT habit_logs (habit_id, date)
            Note over DB: user_id filled by DB default from JWT
        end
        A->>A: revalidatePath("/dashboard")
        A-->>H: { ok: true } + fresh RSC payload in the same response
        H->>D: React reconciles with server truth
    end
```

### 4. Creating and deleting habits

```mermaid
sequenceDiagram
    autonumber
    participant F as AddHabitForm / HabitCard (client)
    participant A as Server Action
    participant DB as Supabase (RLS)

    F->>A: createHabit(name, color)
    A->>A: auth() check · trim · 1–100 chars · color in preset list
    A->>DB: INSERT habits (name, color)
    DB-->>A: OK (user_id set from JWT)
    A->>A: revalidatePath("/dashboard")
    A-->>F: { ok: true } → clear input, toast.success

    F->>A: deleteHabit(habitId) (after confirm)
    A->>A: auth() check
    A->>DB: DELETE habits WHERE id = habitId
    Note over DB: RLS ensures it's the user's row,<br/>ON DELETE CASCADE removes its logs
    A->>A: revalidatePath("/dashboard")
    A-->>F: { ok: true } → toast.success
```

---

## API surface: how the "API" is called

There are **no REST route handlers** (`app/api/**/route.ts`) in this project. The app's server API is made of **Server Actions**, plus the server-side calls to Supabase and Clerk.

### Server Actions (`app/dashboard/actions.ts`)

| Action | Input | Validation | Database operation | Returns |
|---|---|---|---|---|
| `createHabit` | `name: string`, `color?: string` | Signed in; trimmed name 1–100 chars; color must be a preset, otherwise the default | `INSERT INTO habits (name, color)` | `ActionResult` |
| `toggleHabit` | `habitId: string`, `date: "YYYY-MM-DD"` | Signed in; valid date format; not after tomorrow in the user's time zone | `SELECT` then `DELETE` or `INSERT` on `habit_logs` (a `23505` unique violation is treated as success) | `ActionResult` |
| `deleteHabit` | `habitId: string` | Signed in | `DELETE FROM habits WHERE id = …` (logs cascade) | `ActionResult` |

```ts
type ActionResult = { ok: true } | { ok: false; error: string };
```

**How they're invoked:** client components import the functions and call them like async functions inside `startTransition`. Under the hood, Next.js sends an HTTP `POST` to the current page URL (`/dashboard`) with a `Next-Action: <action-id>` header and a serialized argument body. The response carries the result **and** the refreshed RSC payload (because of `revalidatePath`), so the UI updates in a single round-trip.

> Server Actions are reachable by direct POST, so each one checks `auth()` itself and never relies on the UI alone.

### Pages

| Route | Access | Purpose |
|---|---|---|
| `GET /` | Public (signed-in users → `/dashboard`) | Landing page |
| `GET /dashboard` | Signed-in only (else → `/sign-in`) | Habit dashboard |
| `GET /sign-in/*` | Public | Clerk sign-in |
| `GET /sign-up/*` | Public | Clerk sign-up |

### Outbound calls made by the server

| To | Call | Auth |
|---|---|---|
| Supabase PostgREST | `GET /rest/v1/habits`, `GET /rest/v1/habit_logs` (dashboard); `POST`/`DELETE` on the same (actions) | `apikey: <publishable key>` + `Authorization: Bearer <Clerk session JWT>` |
| Clerk | Session verification (Proxy, `auth()`), `getToken()` | `CLERK_SECRET_KEY` |

### Proxy (`proxy.ts`)

Runs before every non-static request:

- `/` with an active session → **redirect** to `/dashboard`
- `/dashboard(.*)` without a session → `auth.protect()` **redirects** to `/sign-in`
- The matcher skips `_next` internals and static files and always includes `/api` routes, ready for future route handlers.

---

## Data model

```mermaid
erDiagram
    CLERK_USER ||--o{ HABITS : owns
    HABITS ||--o{ HABIT_LOGS : "has (cascade delete)"
    CLERK_USER ||--o{ HABIT_LOGS : owns

    CLERK_USER {
        text id "Clerk user id (JWT sub)"
    }
    HABITS {
        uuid id PK
        text user_id "default: auth.jwt()->>'sub'"
        text name
        text color "hex, one of 6 presets"
        boolean archived "default false"
        timestamptz created_at
    }
    HABIT_LOGS {
        uuid id PK
        uuid habit_id FK
        text user_id "default: auth.jwt()->>'sub'"
        date date "YYYY-MM-DD"
        timestamptz created_at
    }
```

Users live in **Clerk**, not in Supabase. Rows are tied to a user through the `user_id` column, which holds the Clerk user ID (the JWT `sub` claim).

### Reference schema

This is the schema the app expects. Compare it with your Supabase project; the column names match what the code queries.

```sql
create table public.habits (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null default (auth.jwt() ->> 'sub'),
  name        text not null check (char_length(name) between 1 and 100),
  color       text,
  archived    boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.habit_logs (
  id          uuid primary key default gen_random_uuid(),
  habit_id    uuid not null references public.habits(id) on delete cascade,
  user_id     text not null default (auth.jwt() ->> 'sub'),
  date        date not null,
  created_at  timestamptz not null default now(),
  unique (habit_id, date)          -- one check-in per habit per day
);

alter table public.habits     enable row level security;
alter table public.habit_logs enable row level security;

create policy "own habits" on public.habits
  for all to authenticated
  using      ((auth.jwt() ->> 'sub') = user_id)
  with check ((auth.jwt() ->> 'sub') = user_id);

create policy "own logs" on public.habit_logs
  for all to authenticated
  using      ((auth.jwt() ->> 'sub') = user_id)
  with check ((auth.jwt() ->> 'sub') = user_id);

create index on public.habit_logs (user_id, date);
```

---

## Security model

| Layer | Protection |
|---|---|
| **Proxy** | `/dashboard` requires a Clerk session. |
| **Server Actions** | Each one calls `auth()` and bails out without a `userId`; inputs are validated (name length, color allow-list, date format, no future dates). |
| **Database (RLS)** | Every row is filtered and checked against `auth.jwt()->>'sub'`. Even a forged `habitId` can't read or modify another user's data. |
| **Ownership on insert** | The client never sends `user_id`; the database fills it in from the verified JWT. |
| **Secrets** | `CLERK_SECRET_KEY` stays server-side in `.env.local` (git-ignored via `.env*`). The `NEXT_PUBLIC_*` values are public by design. |
| **Error leakage** | Database errors are logged server-side; users only see generic messages. |

### Clerk ↔ Supabase integration

The app uses Supabase's **native third-party auth integration with Clerk**, not the deprecated JWT-template approach:

1. Clerk Dashboard → enable the Supabase integration (adds the `role: authenticated` claim to session tokens).
2. Supabase Dashboard → **Authentication → Third-party auth → Add Clerk** and paste your Clerk domain.
3. In code, `createClient(url, key, { accessToken: () => auth().getToken() })`.

---

## Dates, time zones and streaks

The server runs in UTC, but "today" must be the **user's** day.

- `components/timezone-sync.tsx` (client) reads `Intl.DateTimeFormat().resolvedOptions().timeZone` and stores it in a `tz` cookie (one year). If the value changed, it calls `router.refresh()`.
- `lib/timezone.ts` reads and validates that cookie on the server, falling back to **`Asia/Kolkata`**.
- `lib/dates.ts` handles every date as a `YYYY-MM-DD` **string**, using pure UTC calendar math (`addDays`, `getLastNDays`), so DST and offsets can't shift days.

**Streak algorithm** (`lib/streak.ts`):

```
start = today if today is logged, else yesterday
count = 0
while start is in loggedDates:
    count++, start = start - 1 day
return count
```

The dashboard fetches a **30-day window** of logs. A streak that reaches the start of the window is shown as `30+`.

---

## Project structure

```
habittracker/
├── app/
│   ├── layout.tsx                 # Fonts, ThemeProvider, ClerkProvider, Tooltip, Toaster, Header
│   ├── page.tsx                   # Landing page (Spotlight hero, Bento features, CTA)
│   ├── globals.css                # Tailwind v4, design tokens (light/dark), utilities
│   ├── sign-in/[[...sign-in]]/    # Clerk <SignIn> (inside Suspense)
│   ├── sign-up/[[...sign-up]]/    # Clerk <SignUp> (inside Suspense)
│   └── dashboard/
│       ├── page.tsx               # Server Component: fetch + compute + render
│       ├── actions.ts             # Server Actions: create / toggle / delete
│       ├── loading.tsx            # Skeleton (also the Suspense boundary)
│       └── error.tsx              # Error boundary with retry
├── components/
│   ├── header.tsx                 # Logo, theme toggle, UserButton / Sign in
│   ├── add-habit-form.tsx         # Input + color picker → createHabit
│   ├── habit-card.tsx             # Optimistic toggle, streak, delete, glowing border
│   ├── week-dots.tsx              # 7-day dots with tooltips
│   ├── progress-ring.tsx          # SVG daily progress ring
│   ├── theme-provider.tsx         # next-themes wrapper
│   ├── theme-toggle.tsx           # Light / Dark / System menu
│   ├── timezone-sync.tsx          # Writes the "tz" cookie
│   └── ui/                        # shadcn/ui + Aceternity UI source components
├── lib/
│   ├── supabase-server.ts         # The only Supabase client (Clerk token)
│   ├── dates.ts                   # Date-string helpers, getToday(tz)
│   ├── streak.ts                  # calculateStreak()
│   ├── timezone.ts                # getUserTimezone() from cookie
│   ├── colors.ts                  # Habit color presets
│   └── utils.ts                   # cn() class merging
├── types/habit.ts                 # Habit, HabitLog, ActionResult
├── proxy.ts                       # Clerk middleware: redirects + protection
├── next.config.ts                 # cacheComponents, partialPrefetching, Turbopack CSS
└── components.json                # shadcn/ui config
```

---

## Getting started

### Prerequisites

- Node.js **20.9+** (22 LTS recommended)
- A **Clerk** application
- A **Supabase** project with the [schema above](#reference-schema) and the [Clerk integration](#clerk--supabase-integration) enabled

### 1. Install

```bash
git clone https://github.com/Abchoudhary2512/habit-tracker.git
cd habit-tracker
npm install
```

### 2. Environment variables

Create `.env.local` in the project root:

```bash
# Clerk (dashboard → API Keys)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase (dashboard → Project Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

| Variable | Secret? | Notes |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | No | Exposed to the browser by design. |
| `CLERK_SECRET_KEY` | **Yes** | Server only. Never commit it. |
| `NEXT_PUBLIC_SUPABASE_URL` | No | Must be the **bare project URL**, without `/rest/v1/`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No | Safe because RLS protects the data. **Never** use the `service_role` / secret key here. |

Sign-in and sign-up URLs and redirects are configured in code (`ClerkProvider` props and `clerkMiddleware` options), so no extra Clerk env vars are needed.

### 3. Run

```bash
npm run dev
# open http://localhost:3000
```

---

## Deployment

The recommended host is Vercel:

1. Import the GitHub repo into Vercel.
2. Add the four environment variables in **Project → Settings → Environment Variables**.
3. In Clerk, add your production domain and switch to production keys when you go live.
4. Deploy. `proxy.ts` runs as Vercel's routing middleware; Server Components and Actions run as Node functions.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server (Turbopack) |
| `npm run build` | Production build (also typechecks) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `Invalid path specified in request URL` (PGRST125) | `NEXT_PUBLIC_SUPABASE_URL` ends in `/rest/v1/`. Use the bare `https://<ref>.supabase.co`. |
| Habits list is always empty / inserts fail | RLS policies or the `user_id` default are missing, or the Clerk ↔ Supabase third-party auth isn't configured. Check the server console for the logged Supabase error. |
| `blocking-prerender-current-time` error | Reading `new Date()` during prerender. Call `await io()` before reading the current time (see `dashboard/page.tsx`). |
| `usePathname() … outside of <Suspense>` during build | A client component reading the URL (e.g. Clerk `<SignIn>`) must sit inside `<Suspense>`. |
| Clerk components look unthemed in dark mode | Make sure `@clerk/ui/themes/shadcn.css` is imported in `globals.css` and `appearance={{ theme: shadcn }}` is set on `<ClerkProvider>`. |
| Wrong "today" right after midnight | The `tz` cookie isn't set yet (first visit). It's written on load and the page refreshes automatically. |
