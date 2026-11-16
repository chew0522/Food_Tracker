# Food Tracker

A mobile-first PWA for tracking meals with AI-powered photo analysis. Log what you eat by taking a photo or typing a description — Gemini estimates macros, and you can edit or restore the AI result.

Built with **Next.js**, **Supabase**, and **Google Gemini**.

## Features

- Google sign-in via Supabase Auth
- Add meals by photo, nutrition label scan, text description, or combination
- AI estimates carbs, protein, fat, and calories using Gemini
- A meal contains many foods; edit each food's portion and carbs/protein/fat
- "My foods" library of foods you eat often, pickable when logging a meal
- Daily macro/calorie summary
- 7-day meal history with date grouping
- Editable nutrition details per meal

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

Create `.env.local` and fill in:

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `GEMINI_API_KEY` | Google Gemini API key (server-side only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Used by the cleanup job only |
| `CRON_SECRET` | Secret for the `x-cron-secret` header on `/api/cleanup` |

## Tech Stack

- **Framework**: Next.js 16 + React 19 + TypeScript
- **Styling**: Tailwind CSS 3.4
- **Database**: Supabase Postgres
- **Auth**: Supabase Auth (Google OAuth)
- **Storage**: Supabase Storage (auto-delete photos >7 days)
- **AI**: Google Gemini (vision-capable model)
- **Hosting**: Vercel Free Plan

## Project Status

Auth, database, Gemini analysis, photo storage (private bucket with signed URLs), settings, weight history and the 7-day cleanup job are implemented. Remaining: deploy to Vercel and schedule the cleanup cron. Run the SQL files in `supabase/migrations/` in order (001 to 005).
