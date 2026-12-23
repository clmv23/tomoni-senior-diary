# Tomoni Senior Diary and Time Capsule

A private diary and time capsule website for Grade 12 students.
Built with Next.js, TypeScript, Tailwind CSS, shadcn/ui and Supabase.

**Status:** Phase 4 of 5 (diary with pictures, voice and video, calendar, dashboard and time capsules).

## Setup

1. Install Node.js 20.9 or newer, then run `npm install`.
2. Create a project at [supabase.com](https://supabase.com).
3. In Supabase, open **SQL Editor**, paste all of `supabase/migrations/0001_init.sql`, and run it once. Then do the same with `0002_delete_capsule.sql`.
4. In **Authentication > Sign In / Providers**, turn on **Allow anonymous sign-ins**.
5. Copy `.env.example` to `.env.local` and fill in your Project URL and publishable (anon) key.
6. Run `npm run dev` and open http://localhost:3000.

Never commit `.env.local`, and never use the service role key in this app.

## Who is the user?

This is a module of the main Tomoni app, so it has no login screens. For now, each browser gets its own
guest session, and the database privacy rules still apply. Clearing the browser's data loses access to
that guest's diary, so use test data only.

To use the main app's login instead: change `src/lib/user.ts`, then delete `src/app/start`.
Both must use the same Supabase project.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site on your computer |
| `npm run build` | Checks that the site can be deployed |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Checks TypeScript |
| `npm test` | Tests the automatic retry and the database security rules |
| `npm run test:db` | Tests the database security rules, no Supabase account needed |

## Folders

- `src/app/(app)`: private pages
- `src/app/(app)/graduation`: reserved for the graduation page
- `supabase/migrations`: database SQL
- `docs`: database schema and workflow diagrams
- `design-preview`: the clickable design mockup, sample data only
