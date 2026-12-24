# TRD: MessMate

## Folder structure
```
messmate/
  app/
    page.tsx            # today's menu (F1, F2)
    summary/page.tsx    # weekly summary (F4)
    api/rate/route.ts   # save a rating (F2)
  lib/supabase.ts       # one place that talks to the database
  .env.local            # secrets, never committed
```

## Routes / APIs
| Method | Path | What it does | Feature |
|---|---|---|---|
| GET | / | Today's menu with your ratings | F1, F2 |
| POST | /api/rate | Save or update one rating | F2 |
| GET | /summary | 7-day averages (committee only) | F4 |

## Libraries
| Library | Why | Plain-words meaning |
|---|---|---|
| next | Pages + API routes | The app's skeleton |
| @supabase/supabase-js | Talk to the database and auth | The app's phone line to Supabase |
| @supabase/ssr | Keep you signed in across pages | Remembers who you are |

## Environment variables (names only, never values)
- `NEXT_PUBLIC_SUPABASE_URL`: address of your Supabase project
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public key the browser uses
- `COMMITTEE_EMAILS`: comma-separated list allowed to see /summary

## Security
- Row Level Security on: a student can only insert or update their own ratings.
- `.env.local` is in `.gitignore`.
- /summary checks the signed-in email against `COMMITTEE_EMAILS` on the server.

## Testing
- Manual checklist per acceptance criterion in 04-prd.md.
- One script that inserts a test rating and reads the average back.

## Glossary
- **API route**: like a waiter: the page asks, it fetches from the kitchen (database) and brings it back.
- **Row Level Security**: a bouncer on each row that checks whose row it is.
