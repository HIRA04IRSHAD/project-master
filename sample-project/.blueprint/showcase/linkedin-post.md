Our hostel menu used to disappear in a WhatsApp group within an hour. So I built a fix.

The problem: the mess menu was a photo that got buried, and feedback went into a paper register nobody read. The committee was guessing which dishes students disliked.

What I built: MessMate, a mobile web app where students see today's menu and rate each dish in one tap. It has Google sign-in (one rating per student) and a committee-only weekly summary. I planned it with locked docs first, then shipped 4 features in 3 weeks with Next.js, Supabase and Vercel.

The hard part: after 6:30 PM the app showed yesterday's dinner. Dates were stored in UTC, and India is 5.5 hours ahead. I fixed it by converting to IST before every query.

What I learned: store times in UTC, but always ask "which day is it?" in the user's own time zone. And test with real people early: 2 of 6 friends gave up on my first rating screen, so I moved the stars inline.

Code: github.com/sample-student/messmate

#webdevelopment #nextjs #supabase #studentprojects

## Interview pitch
MessMate is a mobile web app that lets hostel students rate each mess dish in one tap, and gives the committee a weekly summary of what to change. The hardest bug was meals showing on the wrong day because of UTC dates, which I fixed by querying in IST.
