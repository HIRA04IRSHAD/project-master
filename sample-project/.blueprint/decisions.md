# Decisions: MessMate

Every important choice and every change of approach is logged here. Old approaches are never deleted.

## D-1 · Stack: Next.js + Supabase + Vercel
- Date: 2026-11-04
- Stage: design
- Previous approach: none (first decision)
- Why: I know some React, Supabase gives a real database and Google sign-in on the free tier, and Vercel deploys on every push.
- Alternatives considered: Flask + SQLite (rejected: I'd have to host a Python server myself); Firebase (rejected: harder to see my data as tables)
- Affects: 02-design.md, 05-trd.md, 08-schema.md

## D-2 · Rating flow: Separate Rate screen → Inline stars on each dish
- Date: 2026-12-09
- Stage: app-flow
- Previous approach: a "Rate this meal" button opening a full Rate screen (06-app-flow.md as locked on 2026-11-09, not logged as a decision then)
- Why we changed: testing with 6 friends showed rating took 3 taps and 2 of them gave up; inline stars take 1 tap.
- Alternatives considered: Keep the Rate screen but pre-select today's meal (rejected: still 2 taps); Swipe-to-rate cards (rejected: too much to build in my time budget)
- Affects: 06-app-flow.md, 07-ui-ux.md, tasks.md
