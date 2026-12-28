# project-blueprint

**[Live demo](https://hira04irshad.github.io/project-master/)**: the dashboard with the sample project (static, read-only).

A Claude Code skill that takes students and beginners from a raw project idea to a finished, explainable project:

**idea → locked planning docs → building → an honest, shareable poster, post pictures and LinkedIn post**

It asks one question at a time (always with suggested answers), writes each planning doc as you go, locks it once you agree, keeps a history of every change of mind, and ends with a poster where every claim points to proof. A small dashboard on `127.0.0.1` shows where you are.

![Poster rendered by the dashboard, dark theme](docs/screenshots/poster-dark.png)

## Why

Beginners usually don't know where to start, add too many features, never finish, and can't explain what they built. project-blueprint fixes that with a fixed sequence of short docs, a scope cutter that pushes back when v1 gets too big, a build log that collects evidence while you code, and a showcase stage that only brags about what the evidence supports.

## Install

1. Copy this folder to your Claude Code skills folder:
   - macOS / Linux: `~/.claude/skills/project-blueprint`
   - Windows: `%USERPROFILE%\.claude\skills\project-blueprint`
2. Make sure Node.js 18 or newer is installed (`node --version`). There is nothing to `npm install`: the scripts use Node's built-in modules only, so it also works offline.

## Use

In any project folder, start Claude Code and type:

```
/project-blueprint
```

or just say "help me plan my project" / "I have a project idea". Claude will:

1. Ask your experience level, weekly time (or "own pace") and goal (portfolio, hackathon, real users, or a research or internship application), then what kind of project it is.
2. Walk through the stages, explaining in one sentence why each one matters:

| # | Stage | Doc | Depends on |
|---|-------|-----|-----------|
| 1 | Plan | `01-plan.md` | – |
| 2 | Design | `02-design.md` | plan |
| 3 | Features | `03-features.md` | plan, design |
| 4 | PRD (Product Requirements Document) | `04-prd.md` | plan, features |
| 5 | TRD (Technical Requirements Document) | `05-trd.md` | prd, design |
| 6 | App flow | `06-app-flow.md` | prd, features |
| 7 | UI/UX | `07-ui-ux.md` | app-flow, design |
| 8 | Schema | `08-schema.md` | trd, features |
| 9 | Build | `tasks.md` + `build-log.md` | trd, app-flow, ui-ux, schema |
| 10 | Showcase | `showcase/poster.json` + `showcase/linkedin-post.md` | build |

   ML, data and research projects use the same 10 stages with different content: design covers data, model and evaluation; app flow becomes the pipeline flow; UI/UX becomes the look of figures and maps; schema becomes the columns of your output files; and the build ends with a write-up instead of a deploy.

3. For the technical stages (TRD, app flow, schema) Claude proposes the whole doc in plain words and you approve or tweak it.
4. Before every lock it runs a consistency check (features, stack choices, no "Later" features sneaking into v1).
5. Changing your mind is safe: the old approach is kept in `decisions.md`, the stage goes back to draft, and every locked stage that depends on it is marked **stale** so nothing silently drifts.

### Open the dashboard

Claude offers to start it, or run it yourself from your project folder:

```
node ~/.claude/skills/project-blueprint/scripts/blueprint.js serve
```

It prints `Blueprint dashboard: http://127.0.0.1:4321` (or the next free port). The page updates every 2 seconds and is read-only: the chat is the source of truth.

| Light | Dark |
|-------|------|
| ![Dashboard in light theme: journey map and a stage doc](docs/screenshots/dashboard-light.png) | ![Dashboard in dark theme: journey map and a stage doc](docs/screenshots/dashboard-dark.png) |
| ![Showcase tab in light theme: poster and LinkedIn post](docs/screenshots/showcase-light.png) | ![Showcase tab in dark theme: poster and LinkedIn post](docs/screenshots/showcase-dark.png) |

- **Journey map**: the 10 stages left to right, coloured by status (todo grey, draft blue, locked green 🔒, stale amber ⚠️, skipped dashed). The current stage is ringed. Click a stage (or use the arrow keys) to open its doc.
- **Docs**: rendered markdown (tables, checklists, code; Mermaid diagrams shown as source with a Copy button), the stage's "why this matters" line, and what it depends on and feeds into.
- **Decisions**: a timeline of `decisions.md` (old → new, why, what it affects) plus recent locks, unlocks and stale cascades.
- **Build**: task progress per feature and the build log as a feed, with PROBLEM entries highlighted.
- **Showcase**: the poster as a 1080 × 1350 SVG in dark, light or gradient, a **Download PNG** button (made in your browser, no upload), the evidence behind each claim on hover, warnings for over-long text or inflated words, and the LinkedIn post with word/hashtag/emoji counts and a **Copy post** button.
- **Post pictures**: up to six more pictures for the post (results, how it was planned, changes of mind, problems solved, progress, the lesson), each made only from your own files and listing its sources. A picture whose facts are missing is left out, with the reason. Download them one by one or all at once as a ZIP.

![The three poster themes](docs/screenshots/poster-light.png)

![Six post pictures made from the sample project](docs/screenshots/post-pictures.png)

## CLI

All commands accept `--dir <projectDir>` (default: the current folder).

```
node scripts/blueprint.js init "<name>"            create .blueprint/ (state.json, decisions.md, build-log.md, showcase/)
node scripts/blueprint.js status [--json]          short summary (--json prints the raw state)
node scripts/blueprint.js kind <app|ml|research>   set the project kind (changes what some stages are about)
node scripts/blueprint.js start <stage>            mark draft + current
node scripts/blueprint.js lock <stage>             mark locked
node scripts/blueprint.js skip <stage> [...]       mark one or more stages skipped
node scripts/blueprint.js unlock <stage> --reason "<why>"
                                                   back to draft; locked stages downstream become stale
node scripts/blueprint.js profile <level|hours|goal> "<value>"
node scripts/blueprint.js slides [--json]          which post pictures the showcase can make
node scripts/blueprint.js serve [--port 4321]      dashboard on 127.0.0.1
```

Stage names are validated and `state.json` is written atomically (temp file + rename).

## Privacy

- Everything is stored as plain files in your project, under `.blueprint/`.
- `serve` also saves its port number in your system's temp folder, so `status` can tell whether the dashboard is running.
- No external server, no accounts, no database, no telemetry.
- The dashboard listens on `127.0.0.1` only, rejects requests for other host names, only answers GET requests, and only serves files inside `.blueprint/` (path traversal and symlinks out of the folder are refused). It loads nothing from the internet: no CDN, no web fonts.
- Your chat goes only to the AI provider you already use with Claude Code. The skill sends nothing anywhere else.

## Files

```
project-blueprint/
  SKILL.md                  instructions for Claude (trigger phrases, behaviour rules, change flow)
  references/stages.md      per stage: why it matters, question bank, doc template
  references/ml-track.md    questions and templates for ML, data and research projects
  references/showcase.md    poster.json schema, post pictures, honesty rules, LinkedIn post rules
  scripts/blueprint.js      CLI + localhost server (Node built-ins only)
  scripts/slides.js         which post pictures a project gets, from its own files
  scripts/build-demo.js     exports a project as a static demo site
  ui/index.html             single-file dashboard (vanilla HTML/CSS/JS)
  tests/blueprint.test.js   tests for the stale cascade, validation and server safety
  tests/kinds.test.js       tests for project kinds, status and skipping
  tests/demo.test.js        tests for the static demo export
  tests/slides.test.js      tests for the post pictures (what each one is made from, and when it is left out)
  docs/screenshots/         images for this README
```

## Tests

```
node --test
```

Covers the transitive stale cascade, stage validation, atomic writes, path-traversal attempts (`../`, encoded `%2e%2e`, backslashes, absolute paths, null bytes, dot-files, a symlink or Windows junction pointing outside), read-only methods, the Host-header check, the port fallback, and the post pictures (each made only from the project's own files, and left out when the facts are missing).

## Try it with the sample

The `sample-project/` folder next to this skill has a filled-in `.blueprint/` for a made-up app called MessMate: six locked stages, one stale stage after a change of approach, two decisions, a build log, a poster and six post pictures.

```
node project-blueprint/scripts/blueprint.js serve --dir sample-project
```

### Static demo

The same dashboard also works without the server. This writes a static copy of the page plus the sample's files, ready for any static host:

```
node project-blueprint/scripts/build-demo.js sample-project _site
```

When no server answers, the page loads that copy and shows "Demo · sample data" instead of "Live". On every push to `main`, `.github/workflows/pages.yml` runs the tests, builds the demo and publishes it to GitHub Pages. The export copies everything listed in `.blueprint/`, so only publish projects you are happy to make public.
