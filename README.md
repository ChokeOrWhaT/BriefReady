# BriefReady

**From unclear requests to clear, agreed project delivery.**

BriefReady is an AI-powered requirement clarification and client–developer collaboration platform built with Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Zod, Supabase (Auth, PostgreSQL with Row Level Security, Private Storage), and the Anthropic Claude API.

---

## Core Architecture & Features

- **Editorial Marketing Homepage & 15s Looping Motion Showreel**: Interactive storyboard illustrating vague request fragments converging into verified requirements, client clarification Q&A, agreed briefs, and live progress.
- **Trust-First AI Requirement Engine**:
  - Server-side Anthropic Claude integration (`src/lib/ai/anthropic.ts`) returning Zod-validated JSON.
  - Strict server-side quote verification (`src/lib/analysis/verifier.ts`) checking every `Confirmed` requirement verbatim against the immutable original request or attributed client answers. Unverified claims are blocked from becoming `Confirmed`.
  - Deterministic local vague-term scanner (`src/lib/analysis/scanner.ts`) always merges findings for phrases like *modern*, *quickly*, *attractive*, *user-friendly*, *secure*, etc.
  - Developer-only recommendations stay separated from client-facing views.
- **Separate Developer Workspace & Client Portal**:
  - Developers manage workspaces, projects, analyses, living briefs, invitations, tasks, milestones, and file sharing (`/dashboard/...`).
  - Invited clients see only their assigned projects, published questions, approved brief snapshots, shared files, and live task progress (`/portal/...`).
- **Dual Backend Modes**:
  - **Live Cloud Mode (Supabase + Anthropic)**: Activates automatically when `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ANTHROPIC_API_KEY` are set in `.env.local`.
  - **Local Sandbox Mode (Zero-Config Evaluation)**: Clearly labelled fallback persisting to `data/briefready-store.json` with real HTTP-only HMAC-signed cookies, `scrypt` password hashing, full RBAC checks, deterministic local scanner, and pre-seeded `Sample Data`.

---

## Setup Guide

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Key variables:
- `NEXT_PUBLIC_APP_URL` — Public base URL (e.g. `http://localhost:3000` or your Vercel domain)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/publishable key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase service role key (never expose to browser)
- `ANTHROPIC_API_KEY` — Server-only Anthropic Claude API key
- `ANTHROPIC_MODEL` — Defaults to `claude-sonnet-4-5`
- `SANDBOX_SESSION_SECRET` — Random 32+ char secret for local sandbox cookie signing when Supabase is not configured
- `RESEND_API_KEY` & `EMAIL_FROM` — Optional email delivery for client invitations

### 3. Configure Supabase & run database migrations

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard (or use the Supabase CLI) and execute the migrations in exact order:
   1. `supabase/migrations/0001_schema.sql` — Tables, indexes, immutability triggers (`original_requests`, approved `project_brief_versions`)
   2. `supabase/migrations/0002_rls.sql` — Row Level Security enforcing project-scoped isolation and client redaction
   3. `supabase/migrations/0003_storage.sql` — Private `project-files` storage bucket & object access policies
3. In **Authentication → URL Configuration**, add `${NEXT_PUBLIC_APP_URL}/auth/callback` and `${NEXT_PUBLIC_APP_URL}/reset-password` to your Redirect URLs.

### 4. Configure Anthropic AI

Add `ANTHROPIC_API_KEY` to `.env.local`. BriefReady sends only project request text and clarification answers (never client contact emails) to Claude and validates all structured output with Zod + server-side quote verification.

### 5. Configure Email (or use Copy Invitation Link fallback)

Set `RESEND_API_KEY` and `EMAIL_FROM` to send invitation emails automatically via Resend. When unconfigured, BriefReady generates cryptographically random, email-bound invitation links with a one-click **Copy Invitation Link** fallback.

### 6. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

In Local Sandbox Mode, `/login` provides optional quick-fill buttons for the clearly labelled **Sample Developer** (`dev@briefready.demo`) and **Sample Client** (`client@briefready.demo`) demo accounts, or you can register fresh accounts cleanly.

### 7. Run checks and tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

### 8. Deploy to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Add all production environment variables (`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `RESEND_API_KEY`, `EMAIL_FROM`) in **Vercel Project Settings → Environment Variables**.
3. Ensure `NEXT_PUBLIC_APP_URL` matches your production domain and is registered in Supabase Auth Redirect URLs.
4. Deploy — Vercel automatically builds Next.js App Router routes and serverless handlers.
