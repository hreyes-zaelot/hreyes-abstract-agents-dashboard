---
id: sp-13-github-pipeline-status
sort: 14
title: GitHub Pipeline Status — Settings Page, OAuth Connection, and Branch-Based Pipeline Data
depends_on: sp-03-spec-detail-panel
---

# Spec: GitHub Pipeline Status

## Purpose

Add a Settings page to manage integrations and connect to GitHub via OAuth. Once connected and a repository is selected, the Specs List gains pipeline status columns and the Spec Detail Panel displays a step-by-step pipeline execution breakdown — all sourced from the spec branches in the connected repository.

This spec:

1. Adds a **Settings** entry to the sidebar navigation
2. Creates a **Settings page** with a section-based layout
3. Implements the **GitHub Integration** section within Settings (OAuth connection + repository selection)
4. Extends the **Specs List** with pipeline status columns
5. Replaces the **Spec Detail Panel** pipeline sections (`sp-03-spec-detail-panel` "Pipeline Execution Section" and "Inner Steps Section") with a richer GitHub-sourced step breakdown

---

## Sidebar Update

### Settings Navigation Item

AT the sidebar navigation section (defined in `nav-01-sidebar`)

I SEE a sixth navigation item added at the bottom of the navigation list, below **Space** and above the divider/user avatar section:

- **Label:** Settings
- **Icon:** gear/cog icon (same size as other nav icons, 14px, inherits `currentColor`)
- **Route:** `/settings`

The Settings nav item follows the same active/inactive styling as all other nav items:

- **Active:** highlighted background (`--color-neutral-700`), 4px left accent bar (`--color-primary-400`), white text, `--font-weight-semibold`
- **Inactive:** no background, `--color-neutral-400` text, `--font-weight-normal`

---

## Screen: Settings Page

### Page Layout

GIVEN I am logged in

WHEN I navigate to `/settings`

I SEE the Settings page.

AT the top of the page
I SEE a page heading:

> **Settings**

The heading uses the same typography as other page headings (H1 style).

Below the heading, the page is divided into two columns:

```
┌──────────────────────────────────────────────────────────────┐
│  Settings                                                    │
├────────────────┬─────────────────────────────────────────────┤
│                │                                             │
│  Section Nav   │  Section Content                            │
│  ┌──────────┐  │                                             │
│  │ GitHub   │  │  (renders the active section)               │
│  │ Integr.  │  │                                             │
│  └──────────┘  │                                             │
│                │                                             │
│                │                                             │
│                │                                             │
└────────────────┴─────────────────────────────────────────────┘
```

**Left column — Section Navigation:**

- Width: 200px, fixed
- Vertical list of section links
- Each link is a text item with padding (`--spacing-3` vertical, `--spacing-4` horizontal)
- The active section link has: background `--color-neutral-800`, left accent bar (3px, `--color-primary-400`), white text (`--font-weight-semibold`)
- Inactive section links: no background, `--color-neutral-400` text, `--font-weight-normal`
- Hover state on inactive links: background `--color-neutral-800` at 50% opacity

The first and currently only section is:

> **GitHub Integration**

The section nav is designed to accommodate future sections without layout changes.

**Right column — Section Content:**

- Flex-grow (fills remaining width)
- Padding: `--spacing-6` on all sides
- Separated from the left column by a 1px vertical border (`--color-neutral-700`)

---

## Settings Section: GitHub Integration

### Not Connected State

GIVEN I am on the Settings page, at the GitHub Integration section
AND I have NOT connected my GitHub account

AT the section content area
I SEE:

A section heading:

> **GitHub Integration**

Below the heading (`--spacing-4` gap), a descriptive paragraph in muted text (`--color-neutral-400`, body font size):

> Connect your GitHub account to view pipeline execution status for your specs directly from your repository.

Below the paragraph (`--spacing-6` gap), a connection card:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  [GitHub Icon]  Connect to GitHub          [Connect GitHub] │
│                 Authorize read access to                    │
│                 your repository contents                    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

The connection card has:

- Background: `--color-neutral-800`
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-lg` (8px)
- Padding: `--spacing-5` (20px) on all sides
- Layout: horizontal flex, items vertically centered

Card contents (left to right):

- **GitHub icon/logo** — 32px, `--color-neutral-200`
- **Text block** (left-aligned, `--spacing-3` gap from icon):
  - Line 1: **Connect to GitHub** — white text, `--font-weight-semibold`, body font size
  - Line 2: *Authorize read access to your repository contents* — `--color-neutral-400`, caption font size
- **Connect GitHub button** — primary button variant, right-aligned (pushed to the right edge via `margin-left: auto`)

WHEN I click the **Connect GitHub** button

→ the backend initiates a GitHub OAuth authorization flow
→ I am redirected to GitHub's authorization page
→ after I authorize the application, GitHub redirects me back to the Settings page
→ the GitHub Integration section transitions to the Connected state

---

### Connected State

GIVEN I am on the Settings page, at the GitHub Integration section
AND I have connected my GitHub account

AT the section content area
I SEE:

A section heading:

> **GitHub Integration**

Below the heading (`--spacing-4` gap), a connection status card:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  [GitHub Icon]  Connected as @username       [Disconnect]   │
│                 ● Connected                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

The connection status card has the same styling as the connection card above, with these contents:

- **GitHub icon/logo** — 32px, `--color-neutral-200`
- **Text block** (left-aligned, `--spacing-3` gap from icon):
  - Line 1: **Connected as @{github_username}** — white text, `--font-weight-semibold`, body font size
  - Line 2: ● **Connected** — green dot indicator followed by green text (`success` color token), caption font size
- **Disconnect button** — ghost/text button variant, red text (`error` color token), right-aligned

---

### Repository Selection

Below the connection status card (`--spacing-6` gap):

I SEE a subsection:

A label:

> **Repository**

Below the label (`--spacing-2` gap), a dropdown select input:

- Full width of the content area
- Styled consistently with other form inputs in the design system
- Background: `--color-neutral-800`
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-md`
- Text: white when a value is selected; `--color-neutral-400` for placeholder
- Placeholder text: *Select a repository…*
- When a repository is selected, shows: `owner/repo-name`

The dropdown lists all repositories accessible to the connected GitHub account, each displaying `owner/repo-name`.

Below the dropdown (`--spacing-2` gap), help text in muted style (`--color-neutral-500`, caption font size):

> Pipeline status will be read from the selected repository's spec branches.

WHEN I select a repository from the dropdown

→ the selection is saved to my user record
→ a brief success indicator appears (green check icon next to the dropdown, fading after 2 seconds)
→ pipeline status columns on the Specs Dashboard begin populating from the selected repository

WHEN I change the selected repository

→ the new selection replaces the previous one
→ pipeline data on the Specs Dashboard refreshes for the new repository

---

### Disconnect Confirmation

WHEN I click the **Disconnect** button

→ a confirmation dialog appears (modal overlay, centered on screen):

**Dialog content:**

- Heading: **Disconnect from GitHub?**
- Body text: *Your GitHub connection and repository selection will be removed. Pipeline status data will no longer be available on the Specs Dashboard.*
- Two buttons at the bottom-right:
  - **Cancel** — secondary/ghost button
  - **Disconnect** — destructive button (red background)

WHEN I click **Cancel**

→ the dialog closes
→ no changes are made

WHEN I click **Disconnect** in the dialog

→ the stored GitHub access token is removed from my user record
→ the repository selection is cleared
→ the section returns to the Not Connected state
→ all pipeline status columns on the Specs Dashboard revert to dashes (`—`)

---

## Data Sources in the Repository

### Branch Naming Convention

Each spec that has been processed by the architect pipeline has a corresponding branch in the repository. The branch name follows this pattern:

```
spec/{spec_id}-{safe_name}[-from-{depends_on_spec_id}]
```

Where:

- `{spec_id}` is the spec's ID (e.g. `sp-10-specs-list`)
- `{safe_name}` is the spec filename without the `.spec` extension, with non-alphanumeric characters replaced by hyphens
- `[-from-{depends_on_spec_id}]` is an optional suffix added when the spec declares a `depends_on` field in its frontmatter

**Example:** A spec with ID `nav-01-sidebar`, filename `nav-01-sidebar.spec`, depending on `sp-11-create-spec-with-file-and-figma` produces the branch:

```
spec/nav-01-sidebar-nav-01-sidebar-from-sp-11-create-spec-with-file-and-figma
```

**Branch matching:** To find a spec's branch, search for branches whose name starts with `spec/{spec_id}-`. If multiple branches match (e.g. from re-runs with different dependencies), use the most recently updated one.

---

### .architect Folder

On each spec branch, the `.architect/` folder at the repository root contains pipeline execution data.

#### pipeline_state.json

Represents the current (or final) pipeline execution state for the spec:

| Field | Type | Description |
|-------|------|-------------|
| `step` | string | The current or last-executed step name |
| `spec_id` | string | The spec ID being processed |
| `spec_name` | string | The spec filename (e.g. `nav-01-sidebar.spec`) |
| `iteration` | integer | The current iteration number (starts at 1) |
| `status` | string | Execution status: `in_progress` or `completed` |
| `branch_name` | string | The full branch name |

#### Step Result Files

Each pipeline step that has completed produces a `{step_name}_result.json` file in `.architect/`. Every step result file shares a common structure:

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | `success`, `needs_work`, `skip`, `failure`, or `partial` |
| `next_step` | string or null | The step to execute next (`null` if pipeline is complete) |
| `data` | object | Step-specific output data |
| `error` | string or null | Error description if the step failed |
| `actual_tokens` | integer | Total tokens consumed by this step |
| `input_tokens` | integer | Input (prompt) tokens consumed |
| `output_tokens` | integer | Output (completion) tokens consumed |
| `total_cost_usd` | float | USD cost for this step |

**Step result files in pipeline execution order:**

1. `initialize_result.json`
2. `load_specs_result.json`
3. `load_state_result.json`
4. `load_external_context_result.json`
5. `plan_result.json`
6. `generate_ab_files_result.json`
7. `translate_ab_to_code_result.json`
8. `validate_mapping_result.json`
9. `lint_code_result.json`
10. `fix_compilation_errors_result.json`
11. `review_code_result.json`
12. `test_and_fix_result.json`
13. `install_and_start_result.json`
14. `e2e_test_and_fix_result.json`

#### completed_specs.json

Located on the **default branch** (not on spec branches). Contains a JSON array of spec IDs that have successfully completed the full pipeline. This file is already consumed by `sp-10-specs-list` for status derivation.

---

### .reports Folder

On each spec branch, the `.reports/` folder may contain timestamped pipeline report files.

#### report-{timestamp}.json

A comprehensive execution report with the following structure:

| Field | Type | Description |
|-------|------|-------------|
| `started_at` | datetime | When the pipeline run started |
| `completed_at` | datetime or null | When the pipeline run ended |
| `duration_seconds` | float | Total wall-clock duration |
| `status` | string | Overall outcome: `success`, `failure`, or `partial` |
| `stages` | array | Array of stage log objects (see below) |
| `files_created` | array of strings | Paths of files created during the run |
| `files_updated` | array of strings | Paths of files modified during the run |
| `token_usage` | object | `{ "input": int, "output": int, "total": int }` |
| `tokens_by_skill` | object | Map of `{ "skill_name": token_count }` |

Each entry in `stages` contains:

| Field | Type | Description |
|-------|------|-------------|
| `stage_name` | string | Name of the pipeline stage |
| `status` | string | `success`, `failure`, `skipped`, or `in_progress` |
| `duration_seconds` | float | How long this stage took |
| `tokens` | integer | Tokens consumed by this stage |
| `errors` | array of strings | Error messages (if any) |
| `details` | object | Stage-specific metadata (files created/updated, warnings) |

If multiple report files exist, the most recent one (by timestamp in the filename) is used.

---

## Specs List — Pipeline Columns

### Updated Spec Card

GIVEN I am on the Specs Dashboard screen
AND I have connected a GitHub repository in Settings
AND I have selected a repository

AT each Spec Card in the Specs container
I SEE the existing columns (Spec ID, Pipeline Status, Iterations, Inner Steps, Cost, Creation Date) PLUS three additional columns appended after the Creation Date column:

| Column | Min Width | Content | Alignment |
|--------|-----------|---------|-----------|
| **Pipeline Step** | 140px | Current/last step name | Left |
| **Step Status** | 100px | Status badge from the step | Center |
| **Iteration** | 60px | Iteration number | Center |

---

### Pipeline Step Column

FOR each spec in the list:

GIVEN the spec has a matching branch with a `pipeline_state.json` file

AT the Pipeline Step column
I SEE the `step` value displayed as a label in monospace font (`--font-family-code`), truncated with ellipsis if it exceeds the column width.

WHEN I hover over the truncated text

→ a tooltip shows the full step name

GIVEN the spec has no matching branch

AT the Pipeline Step column
I SEE a dash (`—`) in `--color-neutral-500`

---

### Step Status Column

FOR each spec in the list:

GIVEN the spec has a matching branch with a `pipeline_state.json` file

AT the Step Status column
I SEE the `status` value rendered as a status chip/badge following the design system's chip patterns:

| Status | Background | Text Color |
|--------|------------|------------|
| `in_progress` | `--color-primary-400` at 15% opacity | `--color-primary-400` |
| `success` | success color at 15% opacity | success color |
| `needs_work` | warning color at 15% opacity | warning color |
| `failure` | error color at 15% opacity | error color |
| `partial` | warning color at 15% opacity | warning color |
| `skip` | `--color-neutral-700` | `--color-neutral-400` |

The badge has: `--radius-full` (pill shape), `--spacing-1` vertical padding, `--spacing-3` horizontal padding, caption font size, `--font-weight-semibold`.

GIVEN the spec has no matching branch

AT the Step Status column
I SEE a **backlog** badge (`--color-neutral-700` background, `--color-neutral-400` text)

---

### Iteration Column

FOR each spec in the list:

GIVEN the spec has a matching branch with a `pipeline_state.json` file

AT the Iteration column
I SEE the `iteration` value displayed as a plain number, center-aligned, body font size

GIVEN the spec has no matching branch

AT the Iteration column
I SEE a dash (`—`) in `--color-neutral-500`

---

### Columns Visibility

GIVEN I have NOT connected a GitHub repository in Settings

→ the Pipeline Step, Step Status, and Iteration columns are NOT rendered
→ the Spec Card layout remains identical to the pre-existing layout

---

## Spec Detail Panel — Pipeline Execution Section

This section **replaces** the "Pipeline Execution Section" and "Inner Steps Section" previously defined in `sp-03-spec-detail-panel`. When GitHub is not connected, the original sp-03 content is shown instead.

---

### Entry

GIVEN I am on the Specs Dashboard screen
AND I have connected a GitHub repository

WHEN I click on a **Spec ID** that has a matching branch in the repository

→ the Spec Detail Panel opens (slides in from the right, as defined in sp-03)
→ below the Spec Content section, I SEE the enhanced **Pipeline Execution** section

---

### Pipeline Summary Row

AT the Pipeline Execution section
I SEE a summary row spanning the full width of the panel content area:

```
┌──────────────────────────────────────────────────────────────────┐
│  Current Step          Status          Iteration      Branch     │
│  translate_ab_to_code  ● in_progress   3              spec/…  ↗  │
└──────────────────────────────────────────────────────────────────┘
```

The summary row has:

- Background: `--color-neutral-800`
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-lg` (8px)
- Padding: `--spacing-4` on all sides
- Layout: horizontal flex, 4 items evenly distributed (`justify-between`)

Each item in the summary row has:

- **Caption label** (top): muted text (`--color-neutral-400`), caption font size, `--font-weight-normal`
- **Value** (bottom): white text, body font size, `--font-weight-semibold`
- Vertical gap between label and value: `--spacing-1`

Item definitions:

1. **Current Step** — caption: "Current Step", value: the `step` field from `pipeline_state.json`, displayed in monospace font
2. **Status** — caption: "Status", value: the `status` field rendered as a colored status badge (same badge styling as the Specs List)
3. **Iteration** — caption: "Iteration", value: the `iteration` number
4. **Branch** — caption: "Branch", value: the `branch_name` truncated with ellipsis (max ~20 characters visible), rendered as a link (`--color-primary-400`, underline on hover). An external link icon (↗, 12px) appears after the text.

WHEN I click the Branch link

→ a new browser tab opens to the branch page on GitHub (e.g. `https://github.com/{owner}/{repo}/tree/{branch_name}`)

---

### Steps Section

AT below the summary row (`--spacing-6` gap)
I SEE a section heading:

> **Steps**

The heading uses H3 typography (body font size, `--font-weight-semibold`, white).

Below the heading (`--spacing-3` gap), I SEE a table with the following columns:

| Column | Width | Alignment | Content |
|--------|-------|-----------|---------|
| **#** | 32px | Right | Step number (1–14) |
| **Step** | flex (fills remaining space) | Left | Step name |
| **Status** | 100px | Center | Status badge |
| **Input** | 80px | Right | Input token count |
| **Output** | 80px | Right | Output token count |
| **Cost** | 70px | Right | USD cost |

**Table header row:**

- Text: `--color-neutral-400`, caption font size, `--font-weight-semibold`
- Bottom border: 1px `--color-neutral-700`
- Background: transparent
- Padding: `--spacing-2` vertical

**Table body rows:**

- Text: white (values), monospace font for step names
- Padding: `--spacing-2` vertical, `--spacing-3` horizontal
- Bottom border: 1px `--color-neutral-800` (subtle separator between rows)
- Row height: 40px minimum
- Hover state: background `--color-neutral-800` at 50% opacity

---

### Step Rows — 14 Steps in Fixed Order

The table always displays all 14 steps in the following fixed order, regardless of which result files exist:

| # | Step Name |
|---|-----------|
| 1 | initialize |
| 2 | load_specs |
| 3 | load_state |
| 4 | load_external_context |
| 5 | plan |
| 6 | generate_ab_files |
| 7 | translate_ab_to_code |
| 8 | validate_mapping |
| 9 | lint_code |
| 10 | fix_compilation_errors |
| 11 | review_code |
| 12 | test_and_fix |
| 13 | install_and_start |
| 14 | e2e_test_and_fix |

---

### Step Row — Completed (result file exists)

GIVEN a `{step_name}_result.json` exists on the spec's branch

AT the corresponding step row
I SEE:

- **#** — the step number
- **Step** — the step name in monospace font (`--font-family-code`), body font size
- **Status** — a colored status badge (same badge styling as defined in the Specs List section)
- **Input** — `input_tokens` from the result, formatted with commas (e.g. `12,340`). If zero, display `0`.
- **Output** — `output_tokens` from the result, formatted with commas. If zero, display `0`.
- **Cost** — `total_cost_usd` from the result, formatted as `$X.XX` (two decimal places). If zero, display `$0.00`.

GIVEN the result file contains an `error` field that is not null

→ a red warning icon (⚠, 14px, error color) appears to the right of the status badge
→ the row is clickable/expandable

WHEN I click a step row that has an error

→ an error detail section expands below the row:
  - Background: error color at 8% opacity
  - Left border: 3px solid error color
  - Padding: `--spacing-3` on all sides
  - Content: the `error` string displayed in monospace font, `--color-neutral-200`, caption font size
  - The section can be collapsed by clicking the row again

---

### Step Row — Pending (no result file)

GIVEN a `{step_name}_result.json` does NOT exist on the spec's branch

AT the corresponding step row
I SEE:

- **#** — the step number
- **Step** — the step name in monospace font, `--color-neutral-500` (dimmed)
- **Status** — a **pending** badge: `--color-neutral-700` background, `--color-neutral-500` text, displaying the text "pending"
- **Input** — `—` in `--color-neutral-600`
- **Output** — `—` in `--color-neutral-600`
- **Cost** — `—` in `--color-neutral-600`

---

### Step Row — Currently Executing

GIVEN the step name matches the `step` value from `pipeline_state.json`
AND the `status` in `pipeline_state.json` is `in_progress`

→ the row has a highlighted background: `--color-primary-400` at 8% opacity
→ the **#** column shows a spinning/pulsing circle indicator (12px, `--color-primary-400`) instead of the step number
→ the status badge shows **in_progress** with a subtle pulse animation (opacity oscillating between 0.6 and 1.0, 2-second cycle)
→ a left border accent appears on the row: 3px `--color-primary-400`

---

### Steps Summary Footer

AT the bottom of the steps table
I SEE a summary/totals row, visually distinct from the step rows:

- Top border: 2px `--color-neutral-700`
- Background: `--color-neutral-800` at 50% opacity
- Text: `--font-weight-semibold`

| Column | Content |
|--------|---------|
| # | (empty) |
| Step | **Total** |
| Status | (empty) |
| Input | Sum of all step `input_tokens`, comma-formatted |
| Output | Sum of all step `output_tokens`, comma-formatted |
| Cost | Sum of all step `total_cost_usd`, formatted as `$X.XX` |

Only steps with existing result files are included in the sums. Steps without results contribute zero.

---

### Execution Report Section

GIVEN a pipeline report file exists in `.reports/` on the spec's branch

AT below the Steps section (`--spacing-6` gap)
I SEE a section heading:

> **Execution Report**

Below the heading (`--spacing-3` gap), I SEE a two-column grid of key-value pairs:

```
┌──────────────────────────────┬───────────────────────────────┐
│  Started                     │  Completed                    │
│  2026-03-18 14:22:05         │  2026-03-18 14:25:47          │
├──────────────────────────────┼───────────────────────────────┤
│  Duration                    │  Overall Status               │
│  3m 42s                      │  ● success                    │
├──────────────────────────────┼───────────────────────────────┤
│  Files Created               │  Files Updated                │
│  24                          │  12                           │
└──────────────────────────────┴───────────────────────────────┘
```

The grid has:

- 2 columns, equal width
- Each cell: `--spacing-3` padding
- Subtle borders between cells: 1px `--color-neutral-800`
- Background: transparent

Each cell contains:

- **Label** (top): `--color-neutral-400`, caption font size
- **Value** (bottom): white, body font size, `--font-weight-semibold`, `--spacing-1` gap from label

Cell definitions:

| Label | Value | Format |
|-------|-------|--------|
| Started | `started_at` from report | `YYYY-MM-DD HH:MM:SS` |
| Completed | `completed_at` from report | `YYYY-MM-DD HH:MM:SS`, or `—` if null |
| Duration | `duration_seconds` from report | Human-readable: `Xh Ym Zs` (omit zero segments, e.g. `3m 42s`, `1h 5m 12s`, `45s`) |
| Overall Status | `status` from report | Colored status badge (same styling as step badges) |
| Files Created | count of `files_created` array | Plain number |
| Files Updated | count of `files_updated` array | Plain number |

---

### Tokens by Skill Section

GIVEN the pipeline report contains a `tokens_by_skill` field with at least one entry

AT below the Execution Report grid (`--spacing-4` gap)
I SEE a subsection heading:

> **Tokens by Skill**

Below the heading (`--spacing-3` gap), I SEE a list of skill entries, sorted by token count descending:

Each entry is a horizontal row:

```
┌──────────────────────────┬────────┬──────────────────────────────┐
│  translate_ab_to_code    │ 25,000 │ ████████████████████████████ │
│  review_code             │  8,000 │ █████████                    │
│  plan                    │  5,200 │ ██████                       │
│  test_and_fix            │  3,100 │ ████                         │
└──────────────────────────┴────────┴──────────────────────────────┘
```

Each row contains:

- **Skill name** (left, 180px width): monospace font, `--color-neutral-200`, body font size
- **Token count** (center, 80px width): right-aligned, comma-formatted number, `--color-neutral-200`
- **Bar** (right, flex-grow): a horizontal bar whose width is proportional to its token count relative to the maximum skill token count
  - Bar height: 8px
  - Bar color: `--color-primary-400`
  - Bar background track: `--color-neutral-800`
  - Border radius: `--radius-full` (pill)
  - The bar for the highest-count skill fills 100% of the available width

Row spacing: `--spacing-2` vertical gap between rows.

GIVEN the pipeline report does not exist OR `tokens_by_skill` is empty

→ the Tokens by Skill section is NOT shown

---

### No Report Available

GIVEN no pipeline report file exists in `.reports/` on the spec's branch

→ the Execution Report section is NOT shown
→ the Tokens by Skill section is NOT shown
→ the panel ends after the Steps section

---

### Fallback When GitHub Is Not Connected

GIVEN I have NOT connected a GitHub repository in Settings

→ the Spec Detail Panel shows the original Pipeline Execution and Inner Steps sections as defined in `sp-03-spec-detail-panel` (iterations, inner steps, cost from database records)
→ no step breakdown, execution report, or tokens by skill sections are shown

---

## Loading States

### Specs List Pipeline Columns — Loading

GIVEN the frontend is fetching pipeline data for the specs list
AND I have connected a GitHub repository

→ the Pipeline Step, Step Status, and Iteration columns each display an animated skeleton placeholder (rectangular, `--color-neutral-800`, pulsing opacity, matching the width and height of the expected content)
→ all other columns (Spec ID, Pipeline Status, etc.) from existing data sources load independently

---

### Spec Detail Panel — Loading

GIVEN the frontend is loading pipeline data for the Spec Detail Panel

→ the Pipeline Summary Row displays four skeleton blocks (one per item), same card background and dimensions
→ the Steps section displays 14 skeleton rows with the same column widths as the real table
→ the Spec Content section above loads independently (it does not wait for pipeline data)

---

## Error States

### Spec Detail Panel — Error

GIVEN the backend cannot retrieve pipeline data from GitHub (token expired, network error, rate limit exceeded, branch not found)

AT the Pipeline Execution section in the Spec Detail Panel
I SEE an error card in place of the pipeline content:

- Background: `--color-neutral-800`
- Border: 1px `--color-neutral-700`
- Border radius: `--radius-lg`
- Padding: `--spacing-5`
- Layout: vertical flex, center-aligned

Card contents:

- Warning icon: 24px, warning/amber color
- Text: **Could not load pipeline data from GitHub** — white, body font size, `--font-weight-semibold`, `--spacing-2` below icon
- Subtext: *Check your connection in Settings or try again later.* — `--color-neutral-400`, caption font size, `--spacing-1` below text
- **Retry** button — secondary button variant, `--spacing-4` below subtext

WHEN I click **Retry**

→ the pipeline data is re-fetched
→ the error card is replaced by the loading skeletons during the fetch
→ if the fetch succeeds, the full pipeline section renders
→ if the fetch fails again, the error card re-appears

---

### Specs List — Error

GIVEN the backend cannot retrieve pipeline data for the specs list

AT the Pipeline Step, Step Status, and Iteration columns for affected specs
I SEE a warning icon (⚠, 14px, `--color-neutral-500`) centered in each column

WHEN I hover over the warning icon

→ a tooltip appears: *Pipeline data unavailable*

---

## Notes

- The frontend never calls the GitHub API directly — all requests go through the backend, which uses the stored OAuth access token
- The GitHub OAuth scopes needed are `repo` (to read private repository contents) and `read:user` (to identify the connected GitHub user)
- The `completed_specs.json` file on the repository's default branch is already consumed by `sp-10-specs-list` for status derivation; this spec adds per-branch pipeline detail on top of that existing behavior
- Branch matching is lenient: search for branches whose name starts with `spec/{spec_id}-` and use the first match; if multiple branches match (e.g. from re-runs with different dependency chains), use the most recently updated one
- The backend may cache GitHub API responses for a short duration to avoid rate limiting — the caching strategy is an implementation detail
- Pipeline step display order is fixed as listed in the "Step Rows" section, matching the canonical order defined in the architect pipeline
- The Settings page layout (left section nav + right content area) is designed to accommodate future sections (e.g. Profile, Notifications, API Keys) without structural changes — future specs simply add new entries to the section nav
- All status badges across this spec (Specs List, Steps table, Summary Row, Report) use the same badge component and color mapping for visual consistency
