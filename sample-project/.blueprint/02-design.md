# Design: MessMate

## Approach
A **mobile-friendly web app**. Students open a link from the WhatsApp group, so there's nothing to install.

## Platform
Mobile web first (most students will open it on a phone), works on desktop too.

## Stack
| Layer | Choice | Why (plain words) |
|---|---|---|
| Frontend | Next.js (React) | You know some React already; pages and routing come built in |
| Backend | Next.js API routes | No separate server to run; like a small kitchen inside the restaurant |
| Database | Supabase (Postgres) | Free tier, a real database, and a dashboard to see your tables |
| Auth | Google sign-in via Supabase | One tap with the college Google account; stops duplicate ratings |
| Hosting | Vercel free tier | Deploys every time you push to GitHub |

See decision D-1 in decisions.md for the options we rejected.

## How the pieces talk
The phone loads a page from Vercel. When you tap a star, the page sends a small message to an API route, which saves one row in Supabase. Think of Supabase as a shared spreadsheet that only the app is allowed to edit.

## Risks and how we'll handle them
- Learning Supabase auth takes longer than planned → follow the official Next.js quickstart, budget 3 hours.
- Menu photo is hard to read → the committee types the menu once a week into a simple form (seeded by hand in v1).
