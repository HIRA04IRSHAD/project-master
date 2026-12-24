# Tasks: MessMate

## Setup
- [x] Create the Next.js app and push to GitHub
  - done when: `git log` shows the first commit
- [x] Create the Supabase project and add the env vars
  - done when: the app reads one row from Supabase locally
- [x] Create the three tables with Row Level Security
  - done when: inserting someone else's rating fails

## F1 · Today's menu
- [x] Seed one week of menu items by hand
  - done when: the table has 28 rows
- [x] Home page lists today's 4 meals
  - done when: today's dishes show on a phone
- [x] Empty and loading states
  - done when: an empty date shows "Menu not posted yet"

## F2 · Rate a dish
- [x] POST /api/rate saves or updates a rating
  - done when: a second rating updates the same row
- [x] Inline star buttons on each dish row (D-2)
  - done when: one tap saves and shows "Saved"
- [ ] Keyboard and screen-reader labels on stars
  - done when: every star reads "Rate <dish> N out of 5"

## F3 · Google sign-in
- [x] Continue with Google button
  - done when: sign-in returns to the menu
- [x] Signed-out users can read but not rate
  - done when: tapping a star while signed out opens sign-in

## F4 · Weekly summary
- [x] Average-only database view
  - done when: the view returns averages without user ids
- [x] /summary page with committee-only check
  - done when: a non-committee email sees the "only committee" message

## Deploy
- [x] Deploy to Vercel
  - done when: the live link loads on a phone
- [ ] Share in the hostel WhatsApp group
  - done when: 20 students have rated at least one dish
