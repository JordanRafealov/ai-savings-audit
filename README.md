# The 60-Second AI Savings Audit

A dark, interactive calculator: a business owner moves a few sliders and instantly sees the hours and dollars AI automation could save them, gets three personalised AI bot recommendations, and leaves their email for the full plan. Every submission is saved as a lead. Built live with Grok Build.

## Stack

- Next.js (App Router), React, plain CSS
- Fonts: Bebas Neue, Space Grotesk, JetBrains Mono (via `next/font/google`)
- Leads storage, picked automatically at runtime (`src/lib/leads.ts`):
  - **Postgres** when `DATABASE_URL` is set (Cursor apps database, Neon, Vercel Postgres). Table `leads`, created by `migrations/`.
  - **Vercel Blob (private)** when `BLOB_READ_WRITE_TOKEN` is set and there is no `DATABASE_URL`. One private JSON object per lead under `leads/`.
  - **In-memory PGlite** for local development when neither is set.

## Email

When `RESEND_API_KEY` is set, each saved lead also gets a copy of their plan by email (sender from `RESEND_FROM`, default `onboarding@resend.dev`). Without the key nothing is sent and the success copy says only "Your plan is saved, we'll be in touch."

## Admin

`/admin` lists every lead, newest first, with KPI tiles (total leads, average $ saved, top business type, 7-day sparkline) and a CSV export. Six demo leads flagged `is_demo` are seeded once on first load; the "Demo leads" toggle hides them. It is protected by a password session cookie (HMAC-signed, httpOnly, 12h). Set the password with the `ADMIN_PASSWORD` environment variable. Without it, admin access stays disabled. The public page never reads leads; the only public write path is the `submitLead` server action, which validates input and recomputes savings on the server.

## Formula (shown in the app under "How we calculate this")

All numbers come from one calculation (`buildPlan` in `src/lib/calc.ts`), shared by the headline, donut, bot cards, saved lead and plan email.

- Inputs are clamped: team size 1 to 25, admin hours per person 1 to 20
- Routine admin saved per week = team size × admin hours × 0.5, split by business type into email, scheduling, reporting and content
- Lead response = 2 minutes saved per lead (leads per month ÷ 4 weeks)
- Cap: total savings never exceed 60% of team size × admin hours × hourly cost × 48 weeks
- Dollars per year = hours saved per week × hourly cost × 48 weeks
- Full-time hires freed = hours saved per year ÷ 1,920
- The 3 bots are the 3 biggest donut slices, one bot per category, showing that slice's exact hours

## Develop

```bash
npm install
ADMIN_PASSWORD=choose-one npm run dev
```

`npm run build` runs `next build` and then applies migrations when `DATABASE_URL` is set.
