---
id: run-06-ui-polish-and-executor-fix
title: UI Polish, Space URL Sync & Executor Fix
depends_on: if-01-base-infra
---

# Spec: UI Polish, Space URL Sync & Executor Fix

## Purpose

Three categories of work: (1) review all previously implemented features for impeccable design quality — fix spacing, transitions, typography, and visual artifacts so the UI looks professional and polished; (2) make space switching reflect in the URL and ensure the UI refreshes when the URL changes; (3) remove non-recomputable columns from the spec list table; (4) fix the run executor service so it can actually invoke the architect pipeline.

---

## 1. Impeccable UI Polish Pass

### Intent

Walk through every page and component that was implemented by previous specs. Apply impeccable design standards to fix visual artifacts, improve spacing, transitions, hover states, and overall polish.

GIVEN the impeccable design skills are available as a technology in the project

FOR each page and component in the dashboard:

→ review spacing and alignment — ensure consistent use of design tokens, no arbitrary pixel values, proper vertical rhythm between sections
→ review transitions and animations — interactive elements (buttons, modals, panels, navigation) should have smooth, purposeful transitions; no jarring state changes
→ review typography — headings, body text, labels, and data should follow the typographic scale with proper hierarchy and contrast
→ review color usage — ensure intentional use of the color palette; status indicators, interactive elements, and data visualization should be visually distinct and accessible
→ review hover, focus, and active states — all interactive elements must have visible and consistent feedback states
→ review empty states and loading states — these should feel designed, not placeholder
→ fix any visual artifacts: misaligned elements, inconsistent borders, orphaned dividers, clipped text, or broken overflow behavior
→ Improve all pages and all components.
→ Improve markdown editors and visualizer.
→ Apply consistent styling to all pages.
---

## 2. Space Switching in URL

### Intent

The active space must be reflected in the URL so that sharing a link or refreshing preserves the space context. Changing the space in the UI must update the URL; navigating to a URL with a space identifier must set that space as active.
All information dsiplayed in the current page needs to be refreshed to the one of the selected space.

GIVEN the current space is stored in a Zustand store backed by a cookie

WHEN the user switches spaces via the UI
THEN the URL must update to include the space identifier (e.g. as a path segment or query parameter)
AND all data-fetching hooks must re-fetch for the new space

WHEN the user navigates to a URL that contains a space identifier
THEN that space becomes the active space
AND the UI renders data scoped to that space

WHEN the user refreshes the page
THEN the space from the URL takes precedence over the cookie
AND the UI loads with the correct space context

---

## 3. Remove Tokens & Cost from Spec List Table

### Intent

The tokens and cost columns in the spec list table display pipeline data that cannot be recomputed after the fact. Remove these columns from the table to avoid showing stale or misleading data.

GIVEN the spec list table currently renders Tokens and Cost columns sourced from pipeline data

→ remove the Tokens column and its formatting logic
→ remove the Cost column and its formatting logic
→ adjust the grid template so remaining columns use the freed space naturally
→ clean up any unused imports, types, or utility functions that were only needed for these columns

---

## 4. Fix Run Executor Service

### Intent

The run executor service builds and spawns the shell command that invokes the architect pipeline. Currently, the path resolution is broken: the service `cd`s into the wrong directory and then references the entry point with a relative path that does not resolve, so the architect never starts.

The architect expects to be invoked from the **repository root** (the parent of the `architect/` directory), like this:

```
cd <pipeline-entry> && python architect/main.py <solution_dir> --auto --spec-id=<ids>
```

Where:
- `<pipeline-entry>` is the directory that **contains** the `architect/` folder
- `<solution_dir>` is the absolute path to the project being built (where specs are written)
- `<ids>` is a comma-separated list of spec IDs matching the YAML front matter `id` field in each `.spec` file

The current executor does this incorrectly:
- It takes `space.pipeline_entry_point` and adds ".main.py"
- Computes `pipeline_dir = Path(pipeline_entry).parent` → `/path/to/abstract-agents/architect/`
- Then runs `cd {pipeline_dir} && python architect/.main.py ...`
- This resolves to `/path/to/abstract-agents/architect/architect/.main.py` — which does not exist

The fix must:
→ compute the correct working directory as the **grandparent** of the entry point file (i.e. the repository root that contains `architect/`)
→ use the entry point filename relative to that root, or use the absolute path directly
→ ensure the spec IDs passed via `--spec-id` match the `id` values written in the YAML front matter of the `.spec` files (they currently do — this should be preserved)
→ ensure the `solution_dir` argument is an absolute path

---

## 5. Acceptance Criteria

### AC1 — Impeccable visual quality

GIVEN any page in the dashboard
WHEN reviewed against impeccable design standards
THEN spacing is consistent and uses design tokens
AND transitions on interactive elements are smooth and purposeful
AND typography follows the established scale with clear hierarchy
AND no visual artifacts remain (misalignment, clipped text, broken overflow, inconsistent borders)

### AC2 — Space reflected in URL

GIVEN the user is on the dashboard
WHEN they switch to a different space
THEN the URL updates to include the new space identifier
AND all visible data refreshes to reflect the new space

### AC3 — URL drives space on load

GIVEN a URL that contains a space identifier
WHEN the user navigates to that URL (fresh load or refresh)
THEN the space from the URL is set as the active space
AND the UI renders data scoped to that space

### AC4 — Tokens and cost columns removed

GIVEN the spec list table
WHEN it renders
THEN no Tokens or Cost columns are displayed
AND the remaining columns fill the available space properly

### AC5 — Run executor invokes architect successfully

GIVEN a run with specs is executed from the dashboard
WHEN the executor builds the shell command
THEN the working directory is the repository root (parent of `architect/`)
AND the entry point resolves to a valid Python file
AND the `--spec-id` values match the front matter `id` fields in the written `.spec` files
AND the architect process starts and begins processing specs

### AC6 — Existing behavior preserved

GIVEN all changes in this spec
WHEN applied
THEN all existing features continue to work as specified by their original specs
AND all unit tests pass
AND all E2E tests pass

---

## Notes

- The UI polish pass should leverage impeccable design skills (i-polish, i-arrange, i-typeset, i-animate) during translation
- Space URL sync must not break deep linking to other pages (spec detail, run detail, etc.)
- The executor fix is a backend-only change in `run_executor_service.py` — no frontend changes needed for that part
- Spec IDs in the database are used as both the `.spec` filename and the YAML `id` field — this is correct and should be preserved
