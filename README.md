# Real-Time CRM — Phase 1: Foundation

This is Phase 1 of the project: a Next.js app wired to a **real PostgreSQL database**
via Prisma, with working email/password authentication (NextAuth.js / Auth.js v5).
There is no mock or hardcoded data anywhere — every page reads/writes the database directly.

## What's included

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Prisma schema covering Users, Organizations, Contacts, Deals, Activities,
  Notifications, and Messages (the last two are ready for Phase 3's real-time layer)
- NextAuth.js v5 with a Credentials provider — passwords are hashed with bcrypt
  and checked against real rows in Postgres
- Signup page (`/signup`) that creates a real Organization + admin User
- Login page (`/login`)
- A protected Dashboard (`/dashboard`) that queries **live counts** from Postgres
  (total contacts, total deals, open deals) — these numbers genuinely change as
  you add data, because there's no mock layer in between

## Prerequisites

- Node.js 18.18+ (Node 20 LTS recommended)
- A PostgreSQL database. Easiest free options:
  - Neon (neon.tech) — serverless Postgres, free tier
  - Supabase (supabase.com) — Postgres + extras, free tier
  - Or a local Postgres install if you prefer

## Setup

1. Install dependencies
   ```bash
   npm install
   ```

2. Configure environment variables
   ```bash
   cp .env.example .env
   ```
   Then edit `.env`:
   - `DATABASE_URL` — paste your real Postgres connection string
   - `AUTH_SECRET` — generate one with `openssl rand -base64 32`

3. Generate the Prisma client and create your tables
   ```bash
   npm run db:generate
   npm run db:migrate
   ```
   This actually creates the tables in your Postgres database (Users, Organizations,
   Contacts, Deals, etc.) based on `prisma/schema.prisma`. You'll be prompted to name
   the migration — anything like `init` is fine.

4. (Optional) Seed one example record so you have something to look at:
   ```bash
   npm run db:seed
   ```
   This logs in as `admin@demo.com` / `password123`. This script writes a real row
   to your real database — it's a one-time convenience, not something the app
   depends on at runtime. Skip this step if you'd rather sign up fresh.

5. Run the dev server
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000` — you'll be redirected to `/login`.

6. Try it out
   - Go to `/signup` and create a real account (this inserts a new Organization
     and User into Postgres)
   - Log in at `/login`
   - You'll land on `/dashboard`, which shows live counts of your contacts and
     deals (currently 0 and 0, until Phase 2 adds the UI to create them)

## Verifying there's no mock data

Open `npx prisma studio` (or `npm run db:studio`) while the app is running. Every
row you see there is exactly what the dashboard and auth pages are reading from —
there's a 1:1 mapping between the database and what renders on screen.

## What's next

- Phase 2: Contacts CRUD pages and a Deals kanban pipeline, all backed by
  Prisma/Postgres (Server Actions, no separate API layer needed)
- Phase 3: A Socket.io server broadcasting real-time updates (deal moved,
  contact added, new chat message) to all connected clients
- Phase 4: Roles/permissions, real SQL-aggregated dashboard stats, search,
  and deployment (Vercel + Neon/Supabase + Railway for the socket server)

## Project structure

```
src/
  app/
    api/
      auth/[...nextauth]/route.ts   # NextAuth handler
      signup/route.ts                # Real user+org creation endpoint
    dashboard/page.tsx                # Protected page, live Postgres counts
    login/page.tsx
    signup/page.tsx
    layout.tsx                       # Wraps app in SessionProvider
    page.tsx                         # Redirects based on auth state
  components/
    Providers.tsx                    # NextAuth SessionProvider wrapper
    SignOutButton.tsx
  lib/
    auth.ts                          # NextAuth config (Credentials + Prisma)
    prisma.ts                        # Prisma client singleton
  types/
    next-auth.d.ts                   # Extends session.user with id/role
prisma/
  schema.prisma                      # Full data model
  seed.ts                            # Optional one-time dev seed script
```
# RealView CRM
