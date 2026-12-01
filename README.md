# The 60-Second AI Savings Audit

A dark, interactive calculator: a business owner moves a few sliders and instantly sees the hours and dollars AI automation could save them, gets three personalised AI bot recommendations, and leaves their email for the full plan. Every submission is saved as a lead. Built live with Grok Build.

## Stack

- Next.js (App Router), React, plain CSS
- Fonts: Bebas Neue, Space Grotesk, JetBrains Mono (via `next/font/google`)
- Leads storage, picked automatically at runtime (`src/lib/leads.ts`):
  - **Postgres** when `DATABASE_URL` is set (Cursor apps database, Neon, Vercel Postgres). Table `leads`, created by `migrations/`.
  - **Vercel Blob (private)** when `BLOB_READ_WRITE_TOKEN` is set and there is no `DATABASE_URL`. One private JSON object per lead under `leads/`.
  - **In-memory PGlite** for local development when neither is set.

## Admin

`/admin` lists every lead, newest first, with a CSV export. It is protected by a password session cookie (HMAC-signed, httpOnly, 12h). Set the password with the `ADMIN_PASSWORD` environment variable. Without it, admin access stays disabled. The public page never reads leads; the only public write path is the `submitLead` server action, which validates input and recomputes savings on the server.

## Formula (shown in the app under "How we calculate this")

- Hours saved per week = team size × admin hours × 0.6 (capped at 60% automation)
- Lead response = 2 minutes saved per lead (leads per month ÷ 4 weeks)
- Dollars per year = hours saved per week × hourly cost × 48 weeks

## Develop

```bash
npm install
ADMIN_PASSWORD=choose-one npm run dev
```

`npm run build` runs `next build` and then applies migrations when `DATABASE_URL` is set.
