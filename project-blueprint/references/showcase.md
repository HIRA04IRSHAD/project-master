# Showcase: honest poster + LinkedIn post

## Sources (and only these)

Build the poster and the post only from:
1. `.blueprint/build-log.md`
2. ticked tasks in `.blueprint/tasks.md`
3. locked docs (`01`–`08`)
4. `.blueprint/decisions.md`
5. `git log` in the project (e.g. `git log --oneline | wc -l`, first and last commit dates)

Do not use chat memory: chats get long, compacted or restarted, and memory drifts. If something isn't in these sources, it doesn't go on the poster.

## Honesty rules

- Every highlight and stat has an `evidence` field pointing to a source line, file, commit hash or count command. No evidence → leave it out.
- Banned words unless literally true and evidenced: **scalable, enterprise, revolutionary, production-grade, AI-powered**. Also avoid "seamless", "cutting-edge", "world-class".
- Prefer concrete numbers: "4 features, 37 commits, 3 weeks".
- Features in "Later" or "Not doing" may appear only as "Next up", never as built.
- A stat is a count you can recompute (commits, features shipped, tasks ticked, weeks between first and last commit, problems solved).
- ML and research results: give the metric, its value and what it was measured on ("0.61 mAP on 3 unseen districts"), with the results file as evidence. Never quote a training score as the result, and show the baseline if there is one.
- Before writing, show the user the final list of claims with their evidence and ask: A: confirm / B: change a claim / C: drop a claim.

## Questions to ask (one at a time, with options)

1. Poster theme: A: dark (recommended for LinkedIn) / B: light / C: gradient
2. Which 3 highlights? Offer 4–6 candidates drawn from build-log, each with its evidence.
3. Post tone: A: humble learner (recommended for first projects) / B: confident builder / C: storytelling
4. Link: A: GitHub repo / B: live demo / C: both (use the demo on the poster, both in the post)
5. Optional screenshot: offer to use an image placed in `.blueprint/showcase/` (png, jpg, webp, gif).

## poster.json schema

```json
{
  "theme": "dark | light | gradient",
  "title": "≤ 30 chars",
  "tagline": "≤ 70 chars",
  "author": "Full name",
  "role": "e.g. 2nd-year CS student",
  "highlights": [
    { "text": "≤ 45 chars", "evidence": "build-log 2026-03-02 · commit a1b2c3d" }
  ],
  "stack": ["≤ 6 items"],
  "stats": [
    { "label": "commits", "value": "37", "evidence": "git log --oneline | wc -l" }
  ],
  "learned": "≤ 110 chars",
  "learned_evidence": "build-log PROBLEM 2026-03-05",
  "link": "github.com/user/repo",
  "screenshot": "screenshot.png (optional, file inside .blueprint/showcase/)",
  "next_up": ["optional, Later features only"]
}
```

Limits: highlights 3–4, stack ≤ 6, stats ≤ 3. `screenshot` is a file name inside `.blueprint/showcase/` (the dashboard only loads images from there). Keep text within the character limits; the dashboard warns when a field is too long.

## linkedin-post.md rules

- 120–220 words (excluding the Interview pitch section).
- First line is a hook. Never "I'm excited to announce".
- Order: problem → what I built → one hard problem I solved (from a PROBLEM line) → what I learned → link → 3–5 hashtags.
- Max 3 emoji.
- Same honesty rules and banned words as the poster.
- End with:

```markdown
## Interview pitch
<Sentence 1: what it is, for whom, and the concrete result.>
<Sentence 2: the hardest problem and how you solved it.>
```

## Template

```markdown
<Hook line>

<Problem, 1–2 sentences>

<What I built, 2–3 sentences with concrete numbers>

<The hard part: problem → fix>

<What I learned>

<link>

#tag1 #tag2 #tag3

## Interview pitch
<two sentences>
```
