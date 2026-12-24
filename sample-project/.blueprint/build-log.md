# Build log: MessMate

- 2026-11-16 · Setup · Next.js app created and pushed to GitHub · evidence: commit 3f9a1c2
- 2026-11-18 · Setup · Supabase tables with Row Level Security; foreign rating insert is rejected · evidence: supabase/migrations/001_init.sql
- 2026-11-19 · PROBLEM · Google sign-in looped back to the login page on Vercel → added the Vercel URL to Supabase's redirect allow-list
- 2026-11-21 · F1 Today's menu · Home lists today's 4 meals from Supabase with empty and loading states · evidence: app/page.tsx, commit 8b21d0e
- 2026-11-25 · F2 Rate a dish · /api/rate upserts one rating per student per dish · evidence: app/api/rate/route.ts
- 2026-11-27 · PROBLEM · Menu showed yesterday's food after 6:30 PM because dates were UTC → converted to IST with Intl.DateTimeFormat before querying
- 2026-11-30 · F3 Google sign-in · One-tap Google sign-in; signed-out users can read but not rate · evidence: commit c47e9aa
- 2026-12-04 · F4 Weekly summary · Committee-only /summary page backed by an average-only view · evidence: app/summary/page.tsx, screenshot showcase/screenshot.png
- 2026-12-06 · Deploy · Live on Vercel · evidence: commit e02b6f1
- 2026-12-09 · F2 Rate a dish · Stars moved inline onto each dish row (D-2); rating is one tap · evidence: commit 91d3b7f
