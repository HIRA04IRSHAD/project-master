# PRD: MessMate

## Users
- **Student**: wants to know what's for lunch and say "this dal was great" in two taps.
- **Committee member**: wants a weekly list of the best and worst dishes.

## Features (v1 only)
### F1 · Today's menu
- User story: As a student, I want to see today's meals so that I know what's coming.
- Acceptance criteria:
  - [ ] Home shows 4 meal cards for today's date (IST)
  - [ ] Each card lists its dishes
  - [ ] If no menu is entered, an empty state says "Menu not posted yet"

### F2 · Rate a dish
- User story: As a student, I want to rate a dish so that the committee hears me.
- Acceptance criteria:
  - [ ] Tapping 1–5 stars on a dish saves the rating
  - [ ] One rating per student per dish per day (a second tap updates it)
  - [ ] Rating needs sign-in

### F3 · Google sign-in
- User story: As a student, I want one-tap sign-in so that I don't make another password.
- Acceptance criteria:
  - [ ] "Continue with Google" signs in and returns to the menu
  - [ ] Signed-out students can still read the menu

### F4 · Weekly summary
- User story: As a committee member, I want average stars per dish for the last 7 days.
- Acceptance criteria:
  - [ ] Table sorted from lowest to highest average
  - [ ] Only committee emails can open the page

## Non-functional
- Performance: home loads in under 2 s on 4G
- Accessibility: stars are buttons with labels ("Rate dal 4 out of 5")
- Privacy: the summary never shows who rated what
