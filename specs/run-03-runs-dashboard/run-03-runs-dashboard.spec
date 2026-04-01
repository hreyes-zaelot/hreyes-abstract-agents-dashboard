---
id: run-03-runs-dashboard
title: Runs Dashboard — Run Management, Execution & Live Logs
sort: 105
depends_on: run-02-spec-dashboard-updates
---

# Spec: Runs Dashboard — Run Management, Execution & Live Logs

## Purpose

Introduce the Runs Dashboard where users create, manage, and execute Runs — ordered groups of Specs sent to the architect pipeline. This spec covers the Run lifecycle from creation through execution to completion, including live log streaming and per-spec progress tracking.

---

## 1. Run Concept

### Intent

A Run is an ordered group of Specs that are executed together through the architect pipeline. A Run belongs to a Space — it is created within the active Space and only visible to members of that Space. A Run has a name, a status reflecting its lifecycle, and an ordered list of Specs. The ordering determines the dependency chain — each Spec depends on the one before it.

### Run Status Lifecycle

| Status | Meaning |
|--------|---------|
| `draft` | Run created but not yet executed |
| `queued` | Execution requested, waiting to start |
| `running` | Pipeline is actively executing |
| `completed` | Pipeline finished successfully |
| `failed` | Pipeline encountered an error |

### Spec Ordering & Dependencies

Each Spec within a Run has a position (1-based). Dependencies are auto-computed from position:

- Position 1: no dependency
- Position N (N > 1): depends on the Spec at position N-1

A Spec can belong to at most one Run at a time.

---

## 2. Runs Dashboard

### Sidebar Navigation

AT the sidebar navigation (defined in `nav-01-sidebar`)

The **Runs** button navigates to the Runs Dashboard Screen at route `/runs`.

WHEN I am on the Runs Dashboard screen or viewing a Run Detail

→ the **Runs** navigation button shows the active state

---

### Page Layout

GIVEN I am logged in

WHEN I navigate to `/runs`

I SEE the Runs Dashboard Screen.

AT the top of the page
I SEE a page heading:

> **Runs**

---

### Create Run Button

AT the top of the Runs Dashboard, near the page heading
I SEE a button labeled:

> **Create Run**

WHEN I click **Create Run**

→ the Create Run Panel opens

---

### Runs List

AT the center of the screen, below the heading
I SEE the Runs container displaying all Runs in the current Space.

Each Run is displayed as a card showing:

- **Run Name** — the user-provided name
- **Status** — a status indicator reflecting the Run's current lifecycle state
- **Spec Count** — number of specs in the run
- **Created Date** — when the Run was created
- **Duration** — elapsed time (if started), formatted as human-readable (e.g. "3m 42s")

AT the Runs container
I SEE the cards ordered by creation date, most recent first.

---

### Run Card — Status Indicators

FOR each Run card:

| Status | Visual Treatment |
|--------|-----------------|
| `draft` | Neutral/muted indicator |
| `queued` | Neutral indicator with "waiting" connotation |
| `running` | Active/animated indicator suggesting ongoing work |
| `completed` | Success indicator |
| `failed` | Error indicator |

---

### Run Card — Click

WHEN I click on a Run card

→ the Run Detail panel opens

This applies to all Run statuses. The detail panel adapts its content based on the Run's current status.

---

### Run Card — Play Button

AT each Run card
I SEE an action area on the right side with:

- A **play button** (▶) — visible when status is `draft` or `failed`

WHEN I click the **play button**

→ the Run execution begins (see Section 5)
→ the Run status transitions to `queued`

WHEN the Run status is `running`

→ the play button is replaced by a visual indicator that the pipeline is active

---

### Play Button — Disabled State

GIVEN the Space has no `solution_dir` configured, no `pipeline_entry_point` configured, or no GitHub repository connected

→ the play button is disabled
→ hovering over it shows a tooltip explaining which configuration is missing

---

### Empty State

GIVEN there are no Runs in the current Space

AT the Runs container
I SEE an empty state message:

> No runs yet. Create a run to group and execute your specs.

And a prominent **Create Run** button.

---

## 3. Create Run Panel

### Panel Behavior

WHEN the Create Run Panel opens

→ it slides in from the right side of the screen
→ it occupies approximately one half of the screen width

---

### Panel Header

AT the top of the panel
I SEE a header:

> **Create Run**

AT the right side of the header
I SEE a close button **(X)**

WHEN I click the close button

→ the panel closes
→ no Run is created

---

### Run Name Field

AT below the header
I SEE a text input labeled:

> **Name**

The user provides a name for the Run.

---

### Spec Selection

AT below the Name field
I SEE a section labeled:

> **Specs**

AT this section
I SEE a list of all available Specs (from the database) that are NOT already assigned to another Run.

Each available Spec shows:

- A selectable action (checkbox or add button)
- The Spec title
- The Spec ID (muted, secondary text)

WHEN I select a Spec

→ the Spec moves from the "available" list to the "selected" list below

---

### Selected Specs — Ordered List

AT below the available Specs
I SEE a section labeled:

> **Selected Specs (Execution Order)**

This section shows all Specs that have been added to the Run, in their execution order.

Each selected Spec shows:

- A drag handle for reordering
- The position number (1, 2, 3, …)
- The Spec title
- An auto-computed dependency label showing which spec it depends on (e.g. "depends on: [title of previous spec]"). The first spec shows "no dependency".
- A remove button **(×)**

---

### Reordering

WHEN I drag a Spec to a new position in the selected list

→ the position numbers update
→ the dependency labels are automatically recomputed based on the new order

---

### Removing a Spec from Selection

WHEN I click the remove button on a selected Spec

→ the Spec is removed from the selected list
→ the Spec reappears in the available list
→ the remaining selected Specs' positions and dependency labels are recomputed

---

### Action Buttons

AT the bottom of the panel
I SEE two buttons:

- **Cancel** — closes the panel, no Run is created
- **Create** — creates the Run

The **Create** button is disabled unless:

- The Name field is not empty
- At least one Spec is selected

---

### Create Action

WHEN I click **Create**

→ a new Run is created with status `draft` in the database
→ the selected Specs are associated with the Run in their specified order
→ the dependency chain for each spec within the Run is set based on position
→ the panel closes
→ the new Run card appears at the top of the Runs container

---

## 4. Editing a Run

### Intent

A Run in `draft` or `failed` status can be edited — the user can add more Specs, remove Specs, reorder Specs, and rename the Run. Runs that are `running` or `completed` cannot be edited.

---

### Edit Entry Point

GIVEN I am viewing the Run Detail panel for a Run with status `draft` or `failed`

AT the Run Detail header area
I SEE an **Edit** button

WHEN I click **Edit**

→ the Run Detail panel switches to an editable state
→ the Run name becomes an editable text input
→ the Specs list shows drag handles for reordering and remove buttons
→ an "Add Specs" section appears showing available Specs (not assigned to any other Run)

---

### Adding Specs

WHEN I am in edit mode

AT the "Add Specs" section
I SEE the list of available Specs (same filtering as Create Run — excludes Specs already in any Run)

WHEN I select a Spec

→ the Spec is added to the end of the selected Specs list
→ its position and dependency label are computed based on its new position

---

### Saving Edits

AT the bottom of the edit view
I SEE two buttons:

- **Cancel** — discards all changes and returns to the read-only detail view
- **Save** — persists the updated name, spec list, ordering, and dependency chain

WHEN I click **Save**

→ the Run is updated
→ positions and dependencies are recomputed from the final order
→ the view returns to read-only mode

---

### Edit Unavailable

GIVEN a Run has status `running` or `completed`

→ the Edit button is NOT shown
→ the Run Detail panel is read-only

---

## 5. Run Execution

### Trigger

WHEN I click the **play button** on a Run card

→ the Run status changes to `queued`
→ the backend begins the execution process

---

### Execution Flow

GIVEN a Run execution is triggered

The system performs the following steps in order:

1. **Write Spec files to disk** — For each Spec in the Run (in order), the system writes its content as a `.spec` file to the **solution directory's `specs/` subfolder** (i.e. `{solution_dir}/specs/`). This is where the architect pipeline reads spec files from. Each file includes YAML frontmatter with `id`, `title`, `figma` (if present), and `depends_on` (computed from the Run's ordering), followed by the spec content. If a file with the same ID already exists, it is overwritten.

```
---
id: [spec-id]
title: [spec-title]
depends_on: [optional-other-spec-id]
figma:
  - name: [optional]
    url: [optional]
---

[SPEC CONTENT]
```

2. **Invoke the pipeline** — The system constructs and executes the shell command. The environment activation command (from Space settings) runs first, then the pipeline script:

```
cd [pipeline_entry_point_dir] && [env_activation_command] && python architect/.main.py [solution_dir] --auto --spec-id=[id1],[id2],[id3] 2>&1 | tee [solution_dir]/.architect/debug.log
```

Where:
- `[pipeline_entry_point_dir]` is the parent directory of the pipeline entry point path
- `[env_activation_command]` is the configured activation command (e.g. `source venv/bin/activate`)
- `[pipeline_entry_point]` is the absolute path to `main.py`
- `[solution_dir]` is the Space's configured solution directory
- `[id1],[id2],[id3]` are the spec IDs in execution order

3. **Track lifecycle** — The system updates the Run status to `running` when the process starts. Start and completion timestamps are recorded. Progress tracking and completion detection are handled by the unified polling described in Section 7.

---

### Re-running a Failed Run

GIVEN a Run has status `failed`

WHEN I click the play button

→ the Run is re-executed from the beginning
→ spec files are re-written to disk (with potentially updated content or ordering if edited)
→ the status resets through `queued` → `running`

---

## 6. Run Detail Panel

### Panel Behavior

WHEN I click on a Run card

→ a Run Detail panel opens from the right side of the screen
→ it occupies approximately one half of the screen width

---

### Panel Header

AT the top of the Run Detail panel
I SEE:

- **Run name**
- **Run status** — a status indicator reflecting the current lifecycle state
- **Duration** — elapsed time since execution started, formatted as human-readable (e.g. "3m 42s"). Not shown if the Run has never been executed. Extracted from the debug.log created datetime and last modified datetime.
- A close button **(X)** on the right side

WHEN I click the close button

→ the Run Detail panel closes

---

### Specs List

AT below the header
I SEE a section labeled:

> **Specs**

This section shows the ordered list of Specs in this Run.

Each Spec shows:

- The position number (1, 2, 3, …)
- The Spec title
- The dependency label (e.g. "depends on: [title of previous spec]"). The first spec shows "no dependency".
- A per-spec status indicator (see Section 7 — Run Progress Tracking)

The Specs list is always visible regardless of Run status.

---

### Run Detail — Draft State

GIVEN the Run has status `draft`

AT the Run Detail panel
I SEE:

- The header with Run name and `draft` status
- The Specs list with the ordered specs and their dependency chain
- An **Edit** button in the header area (as defined in Section 4)
- A **play button** to start execution

No log viewer. No duration.

---

### Run Detail — Queued State

GIVEN the Run has status `queued`

AT the Run Detail panel
I SEE:

- The header with Run name and `queued` status
- The Specs list
- A message below the Specs list indicating the Run is waiting to start

No log viewer yet. No duration.

---

### Run Detail — Running State

GIVEN the Run has status `running`

AT the Run Detail panel
I SEE:

- The header with Run name, `running` status, and a live-updating duration counter
- The Specs list (with per-spec progress indicators from Section 7)
- A **View Log** button below the Specs list

WHEN I click **View Log**

→ a modal opens displaying the pipeline's `debug.log` output in real-time

---

### Run Detail — Completed State

GIVEN the Run has status `completed`

AT the Run Detail panel
I SEE:

- The header with Run name, `completed` status, and the final duration
- The Specs list (all specs showing completed indicator)
- A **View Log** button showing the full log history in the modal

---

### Run Detail — Failed State

GIVEN the Run has status `failed`

AT the Run Detail panel
I SEE:

- The header with Run name, `failed` status, and the duration until failure
- The Specs list (with per-spec progress — some completed, one failed, rest pending)
- A **View Log** button showing the full log history including error output
- An **Edit** button in the header area (as defined in Section 4)
- A **play button** to re-execute the Run

---

## 7. Run Progress Tracking & Completion Detection

### Intent

While a Run is executing, a single polling mechanism tracks per-spec progress and detects Run completion or failure. The system inspects branch presence on the connected repository and reads pipeline result files to determine the Run's state.

---

### Polling Cycle

GIVEN a Run has status `running`

The system performs the following check every 1 minute:

**Step 1 — Find the active Spec via branch inspection**

The system checks the connected repository for branches matching each Spec in the Run, scanning from the **last Spec** (highest position) back to the **first Spec** (position 1).

FOR each Spec in the Run, in reverse position order:

→ the system looks for a branch matching the naming convention `spec/{spec_id}-{safe_name}[-from-{depends_on_spec_id}]`

The **first Spec** (in reverse order) that has a matching branch is considered the **active Spec** — the one the pipeline is currently processing or has most recently processed.

**Step 2 — Determine status from pipeline files**

On the active Spec's branch, the system reads `{solution_dir}/.architect/pipeline_state.json`. This file is written by the pipeline during execution and contains:

- `status` — `"in_progress"` while the pipeline is running, `"failed"` if it encountered an error
- `step` — the name of the step that was last executed or failed
- `spec_id` — the spec being processed
- `spec_name` — the spec's human-readable name

IF `pipeline_state.json` has `status: "failed"`

→ the active Spec failed
→ the Run status transitions to `failed`
→ polling stops

IF the active Spec is the **last Spec** in the Run (highest position), the system additionally checks for `{solution_dir}/.architect/final_report_result.json` on that branch.

IF `final_report_result.json` exists

→ the Run completed successfully
→ the Run status transitions to `completed`
→ polling stops

Otherwise, the pipeline is still in progress — polling continues.

---

### Per-Spec Status Indicators

AT the Specs list in the Run Detail panel:

- Specs **before** the active Spec (earlier positions) → completed indicator
- The **active Spec** itself → active/in-progress indicator (visually highlighted)
- Specs **after** the active Spec (later positions) → pending indicator

---

### No Branch Found Yet

GIVEN a Run has status `running`
AND no Spec in the Run has a matching branch on the repository yet

→ all Specs show a pending indicator
→ this indicates the pipeline has not yet pushed its first branch

---

### Polling Lifecycle

GIVEN a Run has status `running`

→ polling runs periodically until the Run transitions to `completed` or `failed`

GIVEN a Run has status `completed`

→ all Specs show a completed indicator
→ no polling occurs

GIVEN a Run has status `failed`

→ the system performs one final branch check to determine which Spec was active at failure time
→ Specs before the active Spec show completed
→ the active Spec shows failed
→ Specs after the active Spec show pending
→ no further polling occurs

---

## 8. Log Viewer

### Log Modal

WHEN I click **View Log** in the Run Detail panel

→ a modal opens displaying the pipeline log output

The modal shows the content of `{solution_dir}/.architect/debug.log`.

---

### Live Streaming (Running State)

GIVEN the Run has status `running`

→ new log lines appear at the bottom as they are produced
→ the viewer auto-scrolls to follow new output

WHEN I scroll up manually in the log viewer

→ auto-scroll pauses
→ a "Jump to latest" indicator appears at the bottom of the viewer

WHEN I click "Jump to latest"

→ the viewer scrolls to the bottom
→ auto-scroll resumes

---

### Static View (Completed / Failed)

GIVEN the Run has status `completed` or `failed`

→ the log viewer shows the full log history
→ no lines are streaming
→ the viewer is scrollable

---

### Connection Resilience

IF the connection between frontend and backend is interrupted during streaming

→ the frontend reconnects and fetches any missed output
→ no log lines are lost

---

## 9. Constraints & Edge Cases

### Spec Assignment Exclusivity

A Spec that is currently assigned to a Run cannot be added to another Run.

AT the available Specs list in the Create Run Panel or Edit mode

→ Specs that belong to an existing Run are NOT shown in the available list

---

### Spec Removal from a Run

GIVEN a Run is in `draft` or `failed` status

→ Specs can be removed via Edit mode
→ removing a Spec makes it available for other Runs
→ remaining Specs' positions and dependency chain are recomputed

GIVEN a Run is in `running` or `completed` status

→ Specs cannot be removed

---

### Run Deletion

GIVEN a Run is in `draft` or `failed` status

→ the Run can be deleted
→ deleting a Run releases all its Specs (they become available again)

GIVEN a Run is in `running` status

→ the Run cannot be deleted

---

## Notes

- The Runs Dashboard route `/runs` is already defined in the sidebar navigation (`nav-01-sidebar`) but has no implementation yet
- The `--spec-id` flag on `main.py` accepts comma-separated spec IDs, which aligns with how the Run passes its ordered specs
- The `depends_on` field on the Spec model already exists in the database; the Run writes this field into the `.spec` file frontmatter at execution time
- Spec files are written to `{solution_dir}/specs/` — this is where the architect pipeline's `load_specs` step reads from (configured as `paths.specs_dir` in `architect/config/settings.py`, defaulting to `specs`)
- The `tee` command in the pipeline invocation writes output to `{solution_dir}/.architect/debug.log` — the log viewer reads from this file
