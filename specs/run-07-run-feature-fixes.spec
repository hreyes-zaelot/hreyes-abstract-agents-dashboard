---
id: run-07-run-feature-fixes
title: Run Feature Fixes
depends_on: run-06-ui-polish-and-executor-fix
---

# Spec: Run Feature Fixes

## Purpose

Several behaviors in the run feature are broken or incomplete. This spec addresses them in a single pass: the available specs filter incorrectly includes already-running or completed specs; the run creation panel has no way to set the starting point for the first spec; the pipeline entry point is used incorrectly in the executor; the settings form does not load saved values correctly; run status detection is unreliable; and execution duration is not always computed correctly.

---

## 1. Available Specs Filter

### Intent

When the user opens the Create Run Panel or edits a run, the available specs list must only show specs that do not belong to other run.

GIVEN the user opens the Create Run Panel or enters edit mode in the Run Detail Panel

WHEN the available specs list is populated
THEN only specs that do not belong to any run are shown
AND any spec already assigned to a run — regardless of that run's status — is excluded

---

## 2. Run Starting Point (Depends-On Selection)

### Intent

The first spec in a run must start from a known branch. By default this is the repository's main branch, but the user can select a previously executed spec as the starting point — the pipeline will use that spec's branch rather than main. This selection is stored on the run and displayed in both create and detail views.

GIVEN the user opens the Create Run Panel

WHEN the panel renders
THEN a "Starting from" selector appears above the spec list
AND the selector defaults to "Main branch"
AND the selector also lists specs that belong to runs with status `completed`, showing their titles

WHEN the user selects a spec as the starting point
THEN that selection is saved when the run is created
AND the "Starting from" value is visible in the Run Detail Panel below the run name

WHEN the user edits a run in the Run Detail Panel
THEN the "Starting from" selector is shown and editable

WHEN the run is executed
THEN if a starting spec is selected, the first spec's frontmatter includes `depends_on: {selected_spec_id}`
AND if no starting spec is selected (main branch), the `depends_on` field is omitted from the first spec's frontmatter entirely
AND all subsequent specs depend on the previous spec in the run, as before

---

## 3. Pipeline Entry Point Executor Fix

### Intent

The `Pipeline Entry Point` stored in space settings is the repository root — the directory that contains the `architect/` folder. The executor currently misinterprets this value and navigates to the wrong working directory, preventing the pipeline from starting.

GIVEN a run is executed
AND the space has a `Pipeline Entry Point` configured

WHEN the executor builds the shell command
THEN it uses the `Pipeline Entry Point` value directly as the working directory
AND the command takes the form:
  `cd {pipeline_entry_point} && {environment_activation_command} && python architect/main.py {solution_dir} --auto --spec-id={spec_ids}`
AND no additional path derivation (parent, grandparent) is applied to the entry point value

---

## 4. Settings: Load Saved Values from Database

### Intent

The settings form must populate its fields with the values already saved in the database for the active space. Currently, form fields show their UI defaults rather than the stored configuration, making it appear as though settings have not been saved.

GIVEN the user navigates to the Settings page
AND the active space has previously saved configuration values

WHEN the settings form renders
THEN each field is populated with the value stored in the database for that space
AND the environment activation command field shows the saved command, not the placeholder default
AND no field reverts to a hardcoded default if a value exists in the database

WHEN the user updates a field and saves
THEN the new value is persisted
AND the form reflects the updated value on next load

---

## 5. Run Status Detection via Git Branches

### Intent

The current run progress check reads only a local pipeline state file, which can be stale or absent. Status should instead be inferred from which spec branches actually exist in the repository, with the local pipeline state file used only to determine the current active spec's execution state.

GIVEN a run is in `running` status

WHEN the progress endpoint is polled
THEN the system iterates the run's spec list in reverse order
AND checks, for each spec, whether its corresponding git branch exists in the configured repository
AND identifies the first branch found (in reverse order) as the last spec being processed

THEN the system reads the local pipeline state file to get the current spec ID and status
AND if the pipeline state status is `failed`, the run is marked `failed` and `completed_at` is saved
AND if the identified spec's branch contains the final report file, the run is marked `completed` and `completed_at` is saved

THEN per-spec statuses are computed as follows:
- All specs before the identified spec (in forward order) → `completed`
- The identified spec → `active` if in progress, `failed` if the pipeline state says failed
- All specs after the identified spec → `pending`

WHEN no spec branches are found yet (pipeline just started)
THEN all specs are shown as `pending`

---

## 6. Execution Duration

### Intent

The displayed duration of a run must be computed consistently. The start time is always the moment the user triggered execution, saved in the database. The end time is saved when completion or failure is detected; if not yet saved, the current time is used as a fallback.

GIVEN a run has a `started_at` timestamp in the database

WHEN the run is `running`
THEN the displayed duration is computed as current time minus `started_at`

WHEN the progress check detects completion or failure
THEN `completed_at` is saved to the database at that moment

WHEN the run is `completed` or `failed`
THEN the displayed duration is computed as `completed_at` minus `started_at`
AND if `completed_at` is not yet saved in the database, current time is used as the end time fallback

---

## Acceptance Criteria

### AC1 — Available specs are correctly filtered

GIVEN the user opens the Create Run Panel
WHEN the available specs list loads
THEN only specs that do not belong to any run are shown
AND specs already assigned to any run (regardless of status) do not appear

### AC2 — Starting from selection persists and drives executor behavior

GIVEN the user creates a run and selects a completed spec as the starting point
WHEN the run is saved as draft
THEN the Run Detail Panel shows the selected starting spec
AND when the run is executed, the first spec's frontmatter has `depends_on` set to the selected spec's ID
AND when no starting spec is selected, the first spec's frontmatter omits the `depends_on` field entirely

### AC3 — Executor uses Pipeline Entry Point as working directory

GIVEN a space with a valid `Pipeline Entry Point` (repository root)
WHEN a run is executed
THEN the shell command changes directory to the `Pipeline Entry Point` value directly
AND the architect process starts successfully

### AC4 — Settings form loads saved values

GIVEN the active space has saved configuration
WHEN the user opens the Settings page
THEN all fields display their saved database values, including the environment activation command
AND no field shows a hardcoded default in place of a saved value

### AC5 — Run progress reflects branch-based detection

GIVEN a run is in `running` status and some spec branches have been created
WHEN the progress endpoint is called
THEN the last spec whose branch exists is identified as the active spec
AND all prior specs are shown as `completed`
AND all later specs are shown as `pending`
AND when the final spec's branch contains the final report file, the run transitions to `completed`

### AC6 — Duration is correct in all states

GIVEN a run in `running` state
WHEN the run card or detail panel renders
THEN the displayed duration increments from `started_at` to current time

GIVEN a run in `completed` or `failed` state
WHEN the run card or detail panel renders
THEN the displayed duration is fixed from `started_at` to `completed_at`

### AC7 — Existing behavior preserved

GIVEN all changes in this spec
WHEN applied
THEN all previously implemented features continue to work
AND all existing unit and E2E tests pass
