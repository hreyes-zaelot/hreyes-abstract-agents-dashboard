---
id: sp-15-spec-branch-commits
sort: 101
depends_on: std-02-oauth-standards-alignment
---

# Spec: Spec Branch Commits & Pipeline Metrics

## Purpose

Add a `branch_name` field to the Spec database model so each spec can be linked to its Git branch. Use that branch to fetch all commits and display them in the Spec Detail Panel alongside the spec's database details. Commits that correspond to known pipeline steps are interactive and expose per-step metrics. An overall metrics summary aggregates totals across all pipeline-step commits.

---

## Data Model

Specs now have an optional `branch_name` field, used to map them to a GitHub branch. This field is accepted when creating a spec and included in all spec responses (list and detail).

---

## Fetching Branch Commits

Given a spec ID, the backend resolves the spec's `branch_name` from the database, fetches all commits on that branch from GitHub, identifies which commits correspond to pipeline steps, retrieves their metrics, and returns everything to the frontend. If the spec has no branch assigned, it returns a not-found error.

**Commit Message Parsing:**

Commit messages from the pipeline follow this pattern:

```
[STATUS] step_name - description
```

Examples:

```
[SUCCESS] plan - 16 files planned
[SUCCESS] generate_ab_files - 16 ab files generated
[SUCCESS] translate_ab_to_code - 16 files translated (iter 1)
[SUCCESS] lint_code - linting disabled
[SUCCESS] fix_compilation_errors - compilation clean
[SUCCESS] review_code - review disabled
[SUCCESS] test_and_fix - testing disabled
[SUCCESS] install_and_start - deps installed=False, server=True
[SUCCESS] e2e_test_and_fix - testing disabled
[SUCCESS] final_report - report generated
[SUCCESS] load_state - 249 ab files, 108 templates, 15 tech skills
[SUCCESS] load_specs - 17 specs loaded
[SUCCESS] load_external_context - no external sources declared
[SUCCESS] validate_mapping - 16 files validated
[COMPLETE] spec au-02-refresh-tokens
[CLEANUP] remove transient pipeline files
```

**Known step names** (a commit is a "pipeline step commit" if its parsed `step_name` matches one of these):

```
initialize, load_specs, load_state, load_external_context, plan,
generate_ab_files, translate_ab_to_code, validate_mapping, lint_code,
fix_compilation_errors, review_code, test_and_fix, install_and_start,
e2e_test_and_fix, final_report
```

Note: `final_report` is included as a known step even though it does not appear in the 14-step result files. It appears as a commit but does not have a step result JSON.

**Commits that do NOT match a known step name** (e.g. `[COMPLETE] spec ...`, `[CLEANUP] ...`) are returned in the response but flagged as non-interactive.

**Metrics per pipeline-step commit:**

For commits matching a known step, metrics come from two sources:

1. **Token metrics** (`input_tokens`, `output_tokens`, `total_cost_usd`): read from the step result JSON file on the branch (`.architect/steps/{NN}_{step_name}_result.json` or `.architect/{step_name}_result.json`).
2. **File metrics** (`files_added`, `files_modified`, `files_deleted`): computed from the commit's diff stats via the GitHub API (the commit detail endpoint returns `stats.additions`, `stats.deletions` and `files[]` with `status` field indicating `added`, `modified`, or `removed`).

For `final_report` commits (no step result JSON), token metrics are null but file metrics are still computed from the commit diff.

**Summary metrics:**

Sum across all pipeline-step commits:
- `files_added`: total files added
- `files_modified`: total files modified
- `files_deleted`: total files deleted
- `total_input_tokens`: sum of `input_tokens`
- `total_output_tokens`: sum of `output_tokens`
- `total_cost_usd`: sum of `total_cost_usd`

---

## Spec Detail Panel Updates

The Spec Detail Panel is restructured into three sections:

1. **Header** (existing) — spec ID, creation date, pipeline status chip
2. **Spec Detail** (new) — all stored spec fields from the database
3. **Branch Commits** (new) — commits timeline and aggregated metrics

---

### Spec Detail Section

AT below the header

I SEE a section heading:

> **Spec Detail**

Below the heading (`--spacing-3` gap), I SEE the spec fields from the database:

- **Title** — the spec title, displayed as H3 typography
- **Content** — the spec content/description, displayed as body text (existing behavior, moved under this section)
- **Branch** — the `branch_name` value. If non-null, displayed as a monospace label with a link icon. Clicking opens the branch on GitHub in a new tab. If null, displays `—` in `--color-neutral-500`.
- **Depends On** — the `depends_on` spec ID, if non-null. Displayed as a clickable label that opens that spec's detail. If null, not shown.
- **Figma References** — existing figma section (moved under this section)

---

### Branch Commits Section

GIVEN the spec has a branch (either from `branch_name` field or discovered via GitHub)
AND GitHub is connected

AT below the Spec Database Detail section (`--spacing-6` gap)

I SEE a section heading:

> **Branch Commits**

Below the heading, I SEE a metrics summary bar, then the commits timeline.

---

### Metrics Summary Bar

AT below the "Branch Commits" heading (`--spacing-3` gap)

I SEE a horizontal bar with 6 metric cards:

```
┌──────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
│  Files   │  Files   │  Files   │  Input   │  Output  │  Total   │
│  Added   │ Modified │ Deleted  │  Tokens  │  Tokens  │   Cost   │
│   120    │    45    │    3     │  98,000  │  42,000  │  $8.54   │
└──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘
```

The summary bar has:

- Background: `--color-neutral-800`
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-lg` (8px)
- Padding: `--spacing-4` on all sides
- Layout: horizontal flex, 6 items evenly distributed

Each metric card has:

- **Caption label** (top): muted text (`--color-neutral-400`), caption font size
- **Value** (bottom): white text, body font size, `--font-weight-semibold`
- Numbers are comma-formatted. Cost uses `$X.XX` format.

---

### Commits Timeline

AT below the metrics summary bar (`--spacing-4` gap)

I SEE a vertical list of commits, ordered chronologically (most recent first, matching the order returned by the GitHub API).

Each commit is rendered as a row:

```
┌─────────────────────────────────────────────────────────────────────┐
│  ● [SUCCESS] plan - 16 files planned                     Mar 18    │
│    abc123 · github-actions[bot]                                     │
└─────────────────────────────────────────────────────────────────────┘
```

Each commit row has:

- Padding: `--spacing-3` vertical, `--spacing-4` horizontal
- Bottom border: 1px `--color-neutral-800`
- Hover state: background `--color-neutral-800` at 50% opacity (only for pipeline step commits)

Row contents:

- **Left indicator dot** — 8px circle:
  - Pipeline step commits: colored by status (`SUCCESS` = success color, `FAILURE` = error color, etc.)
  - Non-pipeline commits: `--color-neutral-600`
- **Commit message** — body font size, white text. For pipeline step commits, the `step_name` portion is rendered in `--font-weight-semibold`.
- **Date** — right-aligned, `--color-neutral-400`, caption font size, formatted as `MMM DD` (e.g. `Mar 18`)
- **Second line** — SHA (first 7 characters, monospace, `--color-neutral-500`) followed by `·` and author name (`--color-neutral-400`, caption font size)

---

### Pipeline Step Commit — Expanded View

GIVEN a commit is a pipeline step commit (`is_pipeline_step` is true)

WHEN I click on the commit row

→ the row expands to show a metrics detail card below the commit info:

```
┌─────────────────────────────────────────────────────────────────────┐
│  ● [SUCCESS] plan - 16 files planned                     Mar 18    │
│    abc123 · github-actions[bot]                                     │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │  Files +16  ~0  -0    Tokens In: 12,340  Out: 5,200         │  │
│  │  Cost: $0.42                                                 │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

The expanded detail card has:

- Background: `--color-neutral-850` (slightly darker than the row)
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-md`
- Padding: `--spacing-3`
- Margin: `--spacing-2` top, `--spacing-1` bottom

Detail card contents in a compact layout:

- **Files line**: `Files` label followed by `+{added}` in success color, `~{modified}` in warning color, `-{deleted}` in error color — all in caption font size, `--spacing-3` gap between each
- **Tokens line**: `Tokens` label, `In: {input_tokens}` and `Out: {output_tokens}` comma-formatted — caption font size, `--color-neutral-200`
- **Cost**: `Cost: ${total_cost_usd}` — caption font size, `--font-weight-semibold`, white

Clicking the row again collapses the detail card.

---

### Non-Pipeline Commit Row

GIVEN a commit is NOT a pipeline step commit (`is_pipeline_step` is false)

- The row is NOT clickable / NOT expandable
- The cursor remains default (no pointer)
- No hover background change
- The left indicator dot uses `--color-neutral-600`
- The commit message uses `--color-neutral-400` instead of white

---

### Loading State

GIVEN the commits are being fetched

→ the Metrics Summary Bar shows 6 skeleton blocks (same dimensions as the metric cards, pulsing)
→ the Commits Timeline shows 8 skeleton rows (alternating heights to suggest varied content, pulsing)

---

### Error State

GIVEN the commits endpoint returns an error

→ an error card is shown (same styling as the existing pipeline error card in `sp-13-github-pipeline-status`):
  - Warning icon
  - Text: **Could not load branch commits from GitHub**
  - Subtext: *Check your connection in Settings or try again later.*
  - **Retry** button

---

### Empty State

GIVEN the spec has no `branch_name` in the database

→ the Branch Commits section shows:
  - Muted text: *No branch assigned to this spec. Run the pipeline to generate branch data.*
  - No metrics bar, no commits timeline

---

## Acceptance Criteria

### AC1 — branch_name persisted

GIVEN a spec is created with a `branch_name` value
WHEN I retrieve the spec via the API
THEN the `branch_name` field is present in the response

### AC2 — Commits endpoint returns data

GIVEN a spec has a branch with commits
WHEN I call `GET /api/github/specs/{spec_id}/commits`
THEN I receive the full list of commits with pipeline step identification

### AC3 — Pipeline step commits are interactive

GIVEN the Spec Detail Panel is open for a spec with branch commits
WHEN I click a pipeline step commit
THEN the metrics detail card expands showing files, tokens, and cost

### AC4 — Non-pipeline commits are non-interactive

GIVEN the commits list includes non-pipeline commits
THEN those commits display but cannot be clicked or expanded

### AC5 — Metrics summary is correct

GIVEN the branch has multiple pipeline step commits
WHEN I view the Spec Detail Panel
THEN the metrics summary bar shows correct sums of files added, modified, deleted, input tokens, output tokens, and total cost

### AC6 — Spec database detail is visible

GIVEN I open a spec's detail panel
THEN I see the spec's title, content, branch name, depends_on, and figma references from the database

### AC7 — Dead code cleanup

GIVEN this spec replaces parts of the Spec Detail Panel previously defined in `sp-03-spec-detail-panel` and `sp-13-github-pipeline-status`
WHEN this spec is implemented
THEN any components, hooks, types, schemas, service functions, or API endpoints that are no longer referenced by any live code path are removed entirely
AND no backwards-compatibility shims, unused imports, commented-out code, or orphaned files are left behind
AND this includes — but is not limited to — old inner-steps rendering, unused pipeline-related response fields, and any helper components or molecules that only served the replaced sections

### AC8 — Existing behavior preserved

GIVEN the project has existing functionality
WHEN this spec is implemented
THEN all existing features continue to work as specified by their original specs
