# Stages: why, questions, templates

Each stage below has:
- **Why it matters**: say this one sentence before starting the stage (the dashboard shows the same line).
- **Question bank**: pick only what you need, ask one at a time, always with A/B/C options, a one-line trade-off each, and one "(recommended)" for this user's profile.
- **Template**: write the doc progressively into `.blueprint/<file>` as answers come in.

The design, PRD, app flow, UI/UX, schema and build templates here are for **apps**. For ML, data and research projects use the ones in `ml-track.md` for those stages; plan and features below are shared by every kind.

When the last question of a stage approves the whole doc, make "Looks right, lock it" one of its options, so the user confirms once.

Questions are examples. Tailor the options to the user's idea and profile. Skip a question if earlier answers already settle it.

---

## 1. plan → 01-plan.md

**Why it matters:** A one-page plan stops you building the wrong thing, because you agree on the problem and who it's for before writing any code.

**Question bank**
- Ask first: what kind of project is this? A: an app or website / B: ML or data (train, detect, predict) / C: research analysis (answer a question from data). Recommend the one that fits their idea, then save it with `blueprint.js kind app|ml|research`.
- What problem does this solve? (offer 3 phrasings drawn from their idea)
- Who is it for? A: just me / B: my classmates or a small group (recommended) / C: anyone on the internet
- What does success look like in 4 weeks? A: it works for me / B: 5 real people used it (recommended) / C: it won a hackathon (for ML or research, offer a measurable result instead, e.g. "beats a simple baseline on places it has never seen")
- Split it into versions? A: v1 only / B: a small v1 and a bigger v2 (recommended if the idea is large)
- If the project depends on data: where does it come from, how big is it, what does its licence allow, and which part will you use?
- What's the one-line pitch? (offer 3 drafts)
- What are you NOT trying to solve?

**Template**
```markdown
# Plan: <Project name>

## One-liner
<who> can <do what> so that <benefit>.

## Problem
<2–4 sentences, plain words>

## Who it's for
- Primary user: <...>
- Not for: <...>

## Goal and success
- Goal type: <portfolio | hackathon | real users | research or internship application> (from profile)
- v1 success: <measurable outcome> <in N weeks, or no date if own pace>
- v2 success (optional): <what the bigger version adds>

## Data (optional: only if the project depends on data)
| Source | Size | Licence | Filters (what we keep) |
|---|---|---|---|

## Constraints
- Time: <hours/week> for <weeks>, or own pace: about <total> hours
- Experience: <level>
- Budget: <free tiers only | ...>

## Out of scope
- <...>
```

---

## 2. design → 02-design.md

**Why it matters:** Choosing the approach and tools now, sized to your time and skills, saves you from rewriting everything halfway through.

**Question bank**
- Solution approach: A: web app (recommended for most) / B: mobile app / C: browser extension or script
- Platform reach: A: desktop browser / B: mobile-friendly web (recommended) / C: native mobile
- Stack (size to level): A: plain HTML/CSS/JS + a hosted backend like Supabase or Firebase (recommended for first projects) / B: Next.js + Supabase / C: Python (Flask/FastAPI) + SQLite
- Auth: A: none in v1 (recommended if solo use) / B: email magic link / C: Google sign-in
- Hosting: A: GitHub Pages / Netlify / Vercel free tier (recommended) / B: Render / Railway / C: run locally only
- Data: A: browser localStorage / B: hosted Postgres (Supabase) / C: SQLite file

Log each first-time choice in decisions.md with the rejected alternatives.

**Template**
```markdown
# Design: <Project name>

## Approach
<what kind of thing it is and why this approach fits the plan>

## Platform
<web / mobile web / native / extension>

## Stack
| Layer | Choice | Why (plain words) |
|---|---|---|
| Frontend | | |
| Backend | | |
| Database | | |
| Auth | | |
| Hosting | | |

## How the pieces talk
<2–4 sentences, with an analogy>

## Risks and how we'll handle them
- <risk> → <mitigation>
```

---

## 3. features → 03-features.md

**Why it matters:** A short, fixed v1 list is the single biggest reason projects get finished instead of abandoned.

**Question bank**
- Start from the plan's success section: what v1 success needs goes in v1, and what only v2 success needs goes in Later, marked (v2).
- Brainstorm: offer 8–10 candidate features from the plan, ask them to pick their must-haves.
- For each borderline one: A: v1 / B: Later (recommended if over 5) / C: Not doing
- Scope cutter: if v1 has more than ~5, push back once with the time maths, then respect their choice and log it. With "own pace" hours, use total hours instead of weeks.

**Template**
```markdown
# Features: <Project name>

## v1 must-haves (3–5)
1. **<Feature>**: <one line, user's view>
2. ...

## Later
- <Feature> (v2): <why later>

## Not doing
- <Feature>: <why not>

## Time check
<N> features × ~<h> hours ≈ <total> hours ≈ <weeks> weeks at <hours>/week.
(Own pace: stop at the total hours, no weeks.)
```

---

## 4. prd → 04-prd.md

**Why it matters:** The PRD turns each v1 feature into clear "done" rules, so you know exactly when a feature is finished.

**Question bank**
- For each v1 feature, offer a draft user story and 2–4 acceptance criteria; ask: A: looks right / B: tweak / C: too much, cut it down
- Non-functional needs: A: just needs to work on my laptop / B: should load fast on a phone (recommended) / C: must handle many users

**Template**
```markdown
# PRD (Product Requirements Document): <Project name>

## Users
- <persona>: <what they want>

## Features (v1 only)
### F1 · <Feature>
- User story: As a <user>, I want to <action> so that <benefit>.
- Acceptance criteria:
  - [ ] <observable behaviour>
  - [ ] ...

## Non-functional
- Performance: <...>
- Accessibility: <...>
- Privacy: <...>

## Out of scope
- (links to Later / Not doing in 03-features.md)
```

---

## 5. trd → 05-trd.md (Claude proposes)

**Why it matters:** The TRD is the map for the code (folders, routes, libraries, secrets), so you and the AI build in the same direction.

**How to run it:** write the whole doc from 02-design.md and 04-prd.md, explain each term in one plain line (e.g. "an API route is like a waiter: the page asks, it fetches from the kitchen (database) and brings it back"), then ask: A: approve / B: tweak something / C: explain a part more.

**Template**
````markdown
# TRD (Technical Requirements Document): <Project name>

## Folder structure
```
<tree>
```

## Routes / APIs
| Method | Path | What it does | Feature |
|---|---|---|---|

## Libraries
| Library | Why | Plain-words meaning |
|---|---|---|

## Environment variables (names only, never values)
- `EXAMPLE_URL`: <what it is>

## Security
- <secrets in .env, never committed; who can read/write what>

## Testing
- <what to test and how, sized to the user's level>

## Glossary
- <term>: <plain explanation + analogy>
````

---

## 6. app-flow → 06-app-flow.md (Claude proposes)

**Why it matters:** Mapping every screen and how users move between them catches missing pages before they become bugs.

**How to run it:** propose screens for v1 features only, a mermaid flowchart, and the empty/loading/error state for each screen. Ask: A: approve / B: add or remove a screen / C: change the order.

**Template**
````markdown
# App flow: <Project name>

## Screens
| Screen | Purpose | Feature |
|---|---|---|

## Flow
```mermaid
flowchart LR
  Home --> List
  List --> Detail
```

## States per screen
| Screen | Empty | Loading | Error |
|---|---|---|---|
````

---

## 7. ui-ux → 07-ui-ux.md (Claude proposes, user picks the vibe)

**Why it matters:** Deciding the look once (colors, font, components) makes every screen consistent and saves endless fiddling.

**Question bank**
- Vibe: A: calm and minimal (recommended) / B: bold and playful / C: dark and techy
- Font: A: system font stack (recommended, zero setup) / B: Inter / C: a rounded font like Nunito
- Then propose palette (hex), components and per-screen layout; ask A approve / B tweak.

**Template**
```markdown
# UI/UX: <Project name>

## Vibe
<3 words + one sentence>

## Colors
| Role | Hex |
|---|---|
| Background | #FFFFFF |
| Text | #1F2328 |
| Primary | #2563EB |
| Accent | |
| Error | |

## Typography
- Font: <...>; sizes: <...>

## Components
- Button, Card, Input, Empty state, Toast, ...

## Layout per screen
### <Screen>
<wireframe in words or ascii>

## Accessibility
- Contrast ≥ 4.5:1, keyboard reachable, visible focus, labels on inputs.
```

---

## 8. schema → 08-schema.md (Claude proposes)

**Why it matters:** The schema decides how your data is stored, and fixing it later means migrating real data, so it's worth getting right now.

**How to run it:** propose tables for v1 features only, a mermaid erDiagram, a feature → table map and access rules. Explain "table", "row", "foreign key" with the spreadsheet analogy. Ask A approve / B tweak / C explain. If the design has no database, offer to skip this stage.

**Template**
````markdown
# Schema: <Project name>

## Tables
### <table>
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |

## Relationships
```mermaid
erDiagram
  USER ||--o{ ITEM : owns
```

## Feature → table map
| Feature | Tables |
|---|---|

## Access rules
- <who can read/write which rows>
````

---

## 9. build → tasks.md + build-log.md

**Why it matters:** Small tasks with clear "done when" lines turn a big scary project into an hour-at-a-time checklist, and the build log becomes your proof later.

**tasks.md template**
```markdown
# Tasks: <Project name>

## Setup
- [ ] Create repo and folder structure from 05-trd.md
  - done when: `git log` shows the first commit and folders exist

## F1 · <Feature>
- [ ] <task, ≤ ~1 hour>
  - done when: <observable result>

## Deploy
- [ ] Deploy to <host>
  - done when: the live URL loads on a phone
```

**build-log.md lines**
```
- YYYY-MM-DD · <feature/task> · <what was actually built> · evidence: <file / commit hash / screenshot>
- YYYY-MM-DD · PROBLEM · <problem> → <fix>
```

---

## 10. showcase → showcase/poster.json + showcase/linkedin-post.md

**Why it matters:** Being able to show and explain what you built, honestly and with proof, is what turns a project into an opportunity.

See `references/showcase.md`.
