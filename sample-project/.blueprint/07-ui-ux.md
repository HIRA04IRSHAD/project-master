# UI/UX: MessMate

## Vibe
Warm, simple, quick. It should feel like a canteen notice board, not a bank app.

## Colors
| Role | Hex |
|---|---|
| Background | #FFF8F0 |
| Text | #2B2118 |
| Primary | #E0662B |
| Accent (stars) | #F5B301 |
| Error | #C0392B |

## Typography
- Font: system font stack (no download). Sizes: 28 / 20 / 16 / 14.

## Components
- Meal card, Dish row, Star rating (5 buttons), Empty state, Toast ("Saved")

## Layout per screen
### Home
Header with date → 4 meal cards stacked → each card lists dishes. ~~"Rate this meal" button opens the Rate screen.~~ *(needs update: stars now sit inline on each dish row, see D-2)*

### Rate
Full-screen list of today's dishes with stars and a Submit button.

### Weekly summary
Simple table: dish, meal, average, number of ratings.

## Accessibility
- Contrast ≥ 4.5:1 (#2B2118 on #FFF8F0 passes), stars reachable by keyboard, labels on every star.
