---
id: sp-16-token-counts-table-design
sort: 102
depends_on: sp-15-spec-branch-commits
---

# Spec: Token Counts, Spec Table, Creation Flow & Design System

## Purpose

Fix token/cost metric sourcing, improve the spec creation flow with branch and dependency selection, restructure the spec table for useful at-a-glance information, and systematically improve the design system for proper layout, spacing, contrast, and visual quality.

---

## 1. Token Counts from Final Report Commit

### Intent

All token and cost metrics must come from a single source of truth: the `.architect/final_report_result.json` file present in the `[SUCCESS] final_report - report generated` commit on the spec's branch. The current approach of fetching individual step result files must be removed.

### Data Origin

The `[SUCCESS] final_report` commit on the branch contains `.architect/final_report_result.json`:

```json
{
  "metrics": {
    "iterations": 1,
    "ab_files_created": 1,
    "ab_files_modified": 15,
    "code_files_generated": 16,
    "tests_run": 0,
    "tests_passed": 0,
    "total_tokens": 6559721,
    "input_tokens": 6498321,
    "output_tokens": 61400,
    "tokens_by_skill": {
      "plan": 494199,
      "generate_ab_files": 686578,
      "translate_ab_to_code": 5223996,
      "fix_compilation_errors": 154948
    },
    "total_cost_usd": 4.695142200000001
  },
  "report_file": "comments/au-02-refresh-tokens.spec_20260318_000000.txt"
}
```

**Mapping:**
- `metrics.total_tokens`, `metrics.input_tokens`, `metrics.output_tokens` → summary token counts
- `metrics.total_cost_usd` → summary cost
- `metrics.tokens_by_skill` → per-step token breakdown, keyed by step name (e.g., `plan`, `translate_ab_to_code`)
- `report_file` → path to the execution report text file on the branch

No individual step result files (`.architect/steps/NN_*_result.json`) need to be fetched. All data comes from this single file.

### When final_report Commit Exists

- Summary metrics populated from this file
- Per-step token metrics derived from `tokens_by_skill`
- File metrics (added/modified/deleted) still come from commit diffs as in sp-15

### When final_report Commit Does NOT Exist (Pipeline Still Running)

- Summary metrics shown as **"Pending"** — not zero, not a loading skeleton. A distinct visual state indicating the pipeline has not yet completed.
- Per-commit token metrics shown as **"Pending"**
- Individual step data is NOT eagerly fetched. If the user expands a commit row, step data may be fetched lazily on demand.
- The existing per-step file fetching approach must be removed entirely.

---

## 2. Spec Creation — Branch & Depends-On Selection

### Intent

When creating a spec, the user must be able to associate it with a Git branch and optionally declare a dependency on another spec.

### Branch Field

Placed below the Title field, above the Spec content editor.

Two modes, toggled via a segmented control:

- **"Existing branch"** — A searchable dropdown listing all branches from the connected repository. The user selects one.
- **"New branch name"** — A free-text input where the user types a branch name. This does NOT create the branch on GitHub; it only stores the name in the database.

### Depends-On Field

Placed below the Branch field.

- A searchable dropdown listing all known specs (from the database and from the folder)
- Each option shows the spec title
- Optional field — can be left empty or cleared
- Selecting a spec stores its ID as the `depends_on` value

### Content Editor

The existing Tiptap rich text editor is acceptable for spec content. It already supports markdown-like formatting (headings, bold, italic, code blocks, lists, links, blockquotes).

---

## 3. Spec Table — Meaningful Columns

### Intent

The spec list table must show the most useful information at a glance: identity, status, cost, token usage, and date.

### Data Origin

Cost and token totals come from `final_report_result.json` on the spec's branch — the same source as Section 1. For the list view, the pipeline summary must be extended to also return `total_cost_usd` and `total_tokens` per spec from this file. If the final report is not available, show "Pending". If the spec has no branch at all, show "—".

### Columns

| Spec ID | Title | Status | Tokens | Cost | Date |
|---------|-------|--------|--------|------|------|

- **Spec ID** — Short identifier, clickable to open detail panel
- **Title** — Spec title, truncated with ellipsis if too long
- **Status** — Pipeline status chip (backlog, in-progress, done, failed, etc.)
- **Tokens** — Single combined total, formatted compactly (e.g., "6.5M", "494K"). "Pending" if pipeline running, "—" if no branch.
- **Cost** — Formatted as `$X.XX`. "Pending" if pipeline running, "—" if no branch.
- **Date** — Creation date

**Removed from table:** `iteration_count` and `inner_steps_count` columns. These details are available in the spec detail panel only.

### Layout

The table must use CSS Grid so that column headers and data rows share the same column definitions and align properly. No more flex-based rows where columns drift out of alignment.

---

## 4. Design System — Layout, Spacing & Visual Quality

### Intent

Every screen must feel polished, well-spaced, and readable. No cramped layouts, no invisible text, no browser-native controls, no excessive dark colors on the main content area.

---

### 4.1 Page-Level Layout & Spacing

- The main content area (everything right of the sidebar) must have consistent padding on all sides. No content should touch the window edges.
- Page titles must have breathing room below them before content starts.
- Action buttons (like "Create") must be properly spaced from surrounding content.
- The sidebar remains dark-themed. The main content area uses a light background (white or very light neutral).

### 4.2 Component Internal Padding

Every card, panel, section, and interactive element must have adequate internal padding:

- **Cards and panels**: Generous internal padding so content doesn't feel cramped against borders.
- **Table rows**: Sufficient vertical padding for comfortable reading and click targets.
- **Form sections**: Clear spacing between field groups.
- **Side panels**: Proper padding around all content including header and footer areas.
- **Metric cards**: Enough padding so values don't crowd their labels.
- **Error/empty state cards**: Comfortable internal spacing.

### 4.3 Text Contrast & Readability

- **No black text on dark backgrounds** and **no dark text on dark backgrounds**. Every text element must have sufficient contrast ratio against its background.
- On light backgrounds: use dark text (neutral-700 or darker).
- On dark backgrounds (sidebar only): use white or neutral-200 text.
- Labels and secondary text must be clearly distinguishable from primary text while remaining readable.
- Pipeline step names, SHA hashes, dates, and metadata text must all be legible.

### 4.4 Color Scheme Consistency

- Main content area: light theme throughout — white or very light neutral backgrounds.
- The MetricsSummaryBar must use a light background treatment that fits the light page context. Not a dark card floating on a white page.
- Error states must use appropriate semantic colors (light red background, dark red text) — not dark neutral cards.
- Loading skeletons must use light neutral tones matching the light theme.
- Status chips retain their existing color treatment.

### 4.5 Custom Dropdown Component

- All dropdowns in the application must be custom-rendered HTML components, not browser-native `<select>` elements.
- Must support: search/filter input, keyboard navigation (arrow keys, Enter to select, Escape to close), outside-click-to-close.
- Dropdown menus must have proper shadow, border radius, and z-index stacking.
- Items must have hover states, active states, and a clear selected state.
- Searchable dropdowns must have an integrated search input at the top of the dropdown menu.
- Styled consistently with the existing InputField component.

### 4.6 Table / Grid Layout

- The specs table must use a proper CSS Grid layout so columns align between the header row and all data rows.
- Column widths must be appropriate for their content: ID is narrow, Title is flexible (takes remaining space), Status is fixed width, Tokens and Cost are fixed width, Date is fixed width.
- Headers and cells share the same grid template definition.
- Row hover states span the full row width.
- Selected row state is visually distinct but not overwhelming.

### 4.7 Side Panels & Detail Views

- Side panels must have proper internal structure: header area, scrollable content area, and footer/action area.
- Content within panels must not touch the panel edges — proper internal padding throughout.
- Section headings within panels must have clear visual hierarchy.
- Nested content (commit lists, metric bars) must have appropriate containment and spacing.

### 4.8 Responsive Considerations

- The metrics summary bar must wrap gracefully on narrower panels.
- Table columns must handle overflow with ellipsis rather than breaking the layout.
- Side panels must not cause horizontal scroll on the main content area.

---

## Acceptance Criteria

### AC1 — Token metrics from final report

GIVEN a spec's branch has a `[SUCCESS] final_report` commit
WHEN I view the spec detail or the spec table
THEN all token and cost metrics come from `.architect/final_report_result.json`, not from individual step files

### AC2 — Pending state for running pipelines

GIVEN a spec's branch does NOT have a `[SUCCESS] final_report` commit
WHEN I view the spec detail or the spec table
THEN metrics show "Pending" — not zero, not a loading skeleton

### AC3 — Branch selector in spec creation

GIVEN I am creating a new spec
WHEN I fill out the creation form
THEN I can select an existing branch from the repo OR type a new branch name

### AC4 — Depends-on selector in spec creation

GIVEN I am creating a new spec
WHEN I fill out the creation form
THEN I can optionally select a dependency spec from a searchable dropdown

### AC5 — Custom dropdowns

GIVEN any dropdown in the application
THEN it is a custom HTML component, not a browser-native select element
AND it supports search, keyboard navigation, and outside-click-to-close

### AC6 — Spec table columns

GIVEN the specs list is displayed
THEN the table shows: Spec ID, Title, Status, Tokens (single total), Cost, and Date
AND columns are aligned via CSS Grid

### AC7 — Light theme main content

GIVEN any page in the application
THEN the main content area uses a light background
AND all text has sufficient contrast against its background

### AC8 — No low-contrast text

GIVEN any component in the application
THEN there is no black-on-black, dark-on-dark, or otherwise low-contrast text

### AC9 — Consistent padding and spacing

GIVEN any card, panel, table row, form section, or interactive element
THEN it has adequate internal padding and spacing between elements

### AC10 — Light MetricsSummaryBar

GIVEN the MetricsSummaryBar is displayed in the main content area
THEN it uses a light background treatment consistent with the page theme

### AC11 — Semantic error states

GIVEN an error or empty state is displayed
THEN it uses appropriate semantic colors (e.g., light red for errors) not dark neutral cards

### AC12 — Existing sp-15 functionality preserved

GIVEN all changes in this spec are implemented
THEN all behavior defined in sp-15-spec-branch-commits continues to work as specified
