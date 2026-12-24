# ML, data and research track

Use this when the project kind is `ml` (ML or data) or `research` (research analysis). It replaces the app questions and templates in `stages.md` for the stages below. Plan, features and showcase work as usual. Ids and file names don't change: `app-flow` still writes `06-app-flow.md`, it is just about the pipeline.

All the behaviour rules still apply: options for every question, one recommended, plain words, one question at a time.

**Research analysis:** same templates, with these changes:
- Design: replace the Model row with **Method** (e.g. compare groups, regression, map overlay) and Evaluation with **Checks** (sample size, missing data, does the finding hold on another slice of the data). Write the question down before looking at results.
- Leave out rows and sections about training, GPUs and baselines when nothing is trained.

**Small projects:** if one notebook covers it, offer to skip in one step: `blueprint.js skip app-flow ui-ux schema`.

---

## 2. design → 02-design.md

**Question bank**
- Data: A: a ready-made labelled dataset (recommended) / B: public raw data you label yourself / C: data you collect. Check the licence and size before choosing.
- Model: A: fine-tune a small pretrained model (recommended) / B: a classic baseline such as logistic regression or random forest / C: train from scratch (needs far more data and time)
- Outputs: what does one prediction look like? A: a label or number / B: a box / C: an outline (mask or polygon). Pick the simplest one the plan's goal needs.
- Evaluation: how do we split? A: by place, person or time, so the test set is truly new (recommended when rows are related) / B: random split (only if rows are independent) / C: the dataset's official split
- Compute: A: free GPU notebook such as Colab or Kaggle (recommended) / B: own laptop / C: paid cloud GPU
- Showing results: A: README with figures (recommended for v1) / B: an interactive map or notebook / C: a small demo app

**Metric in plain words** (pick one main metric and a simple baseline to beat)

| Task | Main metric | Plain words |
|---|---|---|
| Classification | F1, precision and recall | of what we flagged, how much was right; of what exists, how much we found |
| Boxes (detection) | mAP at a stated IoU | how good the boxes are overall; IoU is how much a predicted box overlaps the true one |
| Outlines (segmentation) | IoU | overlap between predicted and true area |
| Numbers (regression) | MAE | how far off we are on average |

Log the dataset, model, split and metric in decisions.md with the rejected alternatives.

**Template**
```markdown
# Design: <Project name>

## Approach
<what goes in, what comes out, and why this approach fits the plan>

## Choices
| Part | Choice | Why (plain words) |
|---|---|---|
| Data | <source, size, licence> | |
| Model | | |
| Outputs | <label / box / outline / number> | |
| Evaluation | <split, main metric, baseline to beat> | |
| Compute | | |
| Showing results | | |

## How the pieces fit
<2–4 sentences, with an analogy>

## Risks and how we'll handle them
- Data leak (test data seen in training) → <how the split prevents it>
- Too few or uneven examples → <mitigation>
- GPU session ends mid-run → <save checkpoints to ...>
```

---

## 4. prd → 04-prd.md

Use the normal PRD template, with these differences.
- A feature is something the pipeline can do ("find kilns in a new image"). Acceptance criteria are things you can check: a file exists with these columns, the metric is reported on the test set.
- Don't promise a score you can't know yet. Write "reports mAP on the test set and compares it with the baseline", and keep a target score as a goal.
- Non-functional question: A: runs in one free GPU session (recommended) / B: runs on my laptop / C: must handle a very large dataset

**Non-functional section**
```markdown
## Non-functional
- Compute: a full run fits in one free GPU session (<h> hours), or resumes from a checkpoint.
- Reproducible: fixed random seed, pinned library versions, one command or notebook to re-run.
- Honest numbers: metrics come from held-out data only, next to the baseline, with known failures listed.
- Data rules: <licence and credit>; no private or personal data published.
```

---

## 5. trd → 05-trd.md (Claude proposes)

Use the normal TRD template, but replace "Routes / APIs" with scripts, and add settings.

```markdown
## Scripts / notebooks
| Step | File | Reads | Writes | Feature |
|---|---|---|---|---|

## Settings
| Name | Value | Plain-words meaning |
|---|---|---|
| seed | 42 | makes random choices repeat the same way |

## Data and large files
- <where data, checkpoints and outputs live; kept out of git>

## Testing
- Run the whole pipeline on a tiny sample (about 10 items) before any long run.
- Check that no test item appears in the training set.
```

---

## 6. app-flow → 06-app-flow.md: Pipeline flow (Claude proposes)

**How to run it:** propose every step from raw data to results for v1 only, a mermaid flowchart, and what can go wrong at each step. Ask: A: looks right, lock it / B: add or remove a step / C: explain a step.

**Template**
````markdown
# Pipeline flow: <Project name>

## Steps
| Step | Input | Output | Feature |
|---|---|---|---|

## Flow
```mermaid
flowchart LR
  Raw[Raw data] --> Clean[Clean and filter]
  Clean --> Split[Split train / val / test]
  Split --> Train
  Train --> Predict[Predict on test]
  Predict --> Evaluate
  Evaluate --> Figures[Figures and write-up]
```

## What can go wrong
| Step | Problem | How we notice | What we do |
|---|---|---|---|
````

---

## 7. ui-ux → 07-ui-ux.md: Figures (Claude proposes, user picks the look)

**Question bank**
- Look: A: clean and light, good for reports (recommended) / B: dark, good for slides and satellite images / C: match a paper or template
- Main figure: A: examples with predictions drawn on them (recommended) / B: a map of results / C: a chart of the metrics
- Then propose the figure list and colors; ask A: looks right, lock it / B: tweak.

**Template**
```markdown
# Figures: <Project name>

## Look
<3 words + one sentence>

## Colors (same meaning in every figure)
| Meaning | Hex |
|---|---|
| Ground truth | #0072B2 |
| Prediction | #E69F00 |
| Missed or wrong | #D55E00 |
| Background / base map | #F2F2F2 |

## Figures
| # | Shows | Type | Made from (output file) | Feature |
|---|---|---|---|---|

## Rules
- Every figure has a title, axis labels with units, and a legend.
- Maps also have a scale bar, a north arrow and credit for the imagery.
- Show failures as well as good examples.
- Colorblind-safe: never rely on red versus green alone.
- Size: <width × height, dpi>; font: <...>
```

---

## 8. schema → 08-schema.md: Output files (Claude proposes)

**How to run it:** list every file the pipeline writes and the columns of each table file. Analogy: "each step hands the next one a spreadsheet, and this fixes the column headings." Ask: A: looks right, lock it / B: tweak / C: explain.

**Template**
```markdown
# Output files: <Project name>

## Files
| File | Written by (step) | One row is | Used by |
|---|---|---|---|
| outputs/predictions.csv | Predict | one prediction | Evaluate, Figures |
| outputs/metrics.json | Evaluate | – | Write-up |

## Columns
### outputs/predictions.csv
| Column | Type | Unit / range | Notes |
|---|---|---|---|
| item_id | text | | matches the input file |
| score | number | 0–1 | how sure the model is |

## Conventions
- Missing values: <...>; coordinates: <system, e.g. WGS 84 lon/lat>; dates: YYYY-MM-DD
- Every metrics file records the split, the seed and the run date.

## Feature → file map
| Feature | Files |
|---|---|
```

---

## 9. build → tasks.md + build-log.md

Use the normal tasks and build-log format. Put a tiny end-to-end run early, and end with a write-up group instead of Deploy.

```markdown
## Setup
- [ ] Create the repo, folders and pinned requirements from 05-trd.md
  - done when: the imports run in a fresh session
- [ ] Run the whole pipeline on about 10 items
  - done when: every file in 08-schema.md exists with the right columns

## F1 · <Feature>
- [ ] <task, ≤ ~1 hour of your time; note long training runs separately>
  - done when: <observable result>

## Write-up
- [ ] Write the README from the real outputs
  - done when: every number matches outputs/metrics.json and every figure comes from the pipeline
- [ ] Re-run check in a fresh session
  - done when: following only the README gives the same metrics, within <tolerance>
- [ ] List limits and failures
  - done when: the README says where the results should not be trusted
```

Build-log evidence for ML is the output file and the run settings, for example: `evidence: outputs/metrics.json (seed 42) · commit a1b2c3d`.
