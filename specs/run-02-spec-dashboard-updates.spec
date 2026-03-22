---
id: run-02-spec-dashboard-updates
title: Spec Dashboard — Creation Modes, Detail Updates & Cleanup
sort: 104
depends_on: run-01-space-and-settings
---

# Spec: Spec Dashboard — Creation Modes, Detail Updates & Cleanup

## Purpose

Update the Spec creation flow with two distinct modes (import from branch and create from scratch), clean up superseded behaviors from earlier specs, and align the Spec Dashboard with the new Runs-based execution model.

---

## 1. Spec Creation — From Existing Branch

### Intent

When a spec already exists as a `.spec` file on a GitHub branch, the user can import it into the dashboard. The system auto-detects the file, shows a preview, and saves the spec to the database upon confirmation.

### Branch Naming Convention

Branches created by the architect pipeline follow this pattern:

```
spec/{spec_id}-{safe_name}[-from-{depends_on_spec_id}]
```

Where `{spec_id}` is the spec's ID, `{safe_name}` is the spec filename sanitized to alphanumeric and hyphens, and the `-from-{depends_on_spec_id}` suffix is present only when the spec declares a dependency.

### Spec File Location

Spec files on a branch are located in the `specs/` folder at the repository root. The backend extracts the `spec_id` from the branch name and looks for a matching `.spec` file in that folder (e.g. `specs/{spec_id}.spec`).

---

### Create Spec Panel — Mode Selector

GIVEN I am on the Specs Dashboard screen
AND I have connected a GitHub repository in Settings

WHEN I click the **Create** button

→ the Create Spec Panel opens

AT the Create Spec Panel
I SEE a mode selector at the top of the form with two options:

- **From Branch**
- **From Scratch**

The default selection is **From Scratch**.

---

### From Branch — Branch Selection

GIVEN I have selected **From Branch** mode

AT below the mode selector
I SEE a searchable dropdown labeled:

> **Branch**

The dropdown lists all branches from the connected repository.

WHEN I select a branch

→ the system searches for a `.spec` file on that branch matching the branch naming convention
→ a loading indicator appears while the file is being fetched

---

### From Branch — Spec File Preview

GIVEN I have selected a branch
AND a `.spec` file was found on that branch

AT below the Branch dropdown
I SEE a preview area showing the spec file content rendered as formatted markdown.

AT above the preview area
I SEE a label showing the detected file path.

The spec file uses YAML frontmatter followed by the spec body:

```
---
id: my-feature-spec
title: My Feature Title
depends_on: other-spec-id
figma:
  - name: Feature Screen
    url: https://www.figma.com/design/...
---

[spec content as markdown]
```

Where `depends_on` and `figma` are optional fields. A minimal header requires only `id` and `title`.

The **Title** field is auto-populated from the spec file's frontmatter `title` field or the first H1 heading.

The **Content** field is auto-populated with the spec file body (below the frontmatter).

The **Figmas** fields is auto-populated with the spec figmas if present.

The user may edit both the Title and Content before saving as well as Figma references.

---

### From Branch — No Spec File Found

GIVEN I have selected a branch
AND no `.spec` file was found matching the branch convention

AT below the Branch dropdown
I SEE a message in muted text:

> No spec file found on this branch. You can still create a spec manually by switching to "From Scratch" mode.

The **Create** button remains disabled.

---

### From Branch — Save

WHEN I click **Create** (with a valid branch selected and spec content loaded)

→ a new Spec is created in the database
→ the `branch_name` is set to the selected branch name
→ the `content` is set to the (potentially edited) spec content
→ the figmas are set if present in the file
→ the Create Spec Panel closes
→ the new Spec Card appears at the top of the Specs container

No `depends_on` is set during creation from branch. Clean that up.

---

### From Branch — Visibility

GIVEN I have NOT connected a GitHub repository in Settings

→ the mode selector is NOT shown
→ the Create Spec Panel behaves as "From Scratch" only (existing behavior)

---

## 2. Spec Creation — From Scratch

### Intent

Users can write a spec directly in the dashboard. This creates the spec in the database only. No `.spec` file is written to disk — that happens when the spec is assigned to a Run and executed. No branch is associated. No `depends_on` is selectable during creation.

---

### From Scratch — Form

GIVEN I have selected **From Scratch** mode (or GitHub is not connected)

AT the Create Spec Panel
I SEE the existing form fields:

- **Title** — text input
- **Spec** — rich text editor with markdown formatting
- **Figmas** - name and url for figma modules or design references

No Branch field. No Depends On field.

---

### From Scratch — Save

WHEN I click **Create**

→ a new Spec is created in the database
→ no `.spec` file is written to disk (files will be created later on)
→ the Create Spec Panel closes
→ the new Spec Card appears at the top of the Specs container

---

## 3. Superseded Behavior

### Spec Card Selection Mode (sp-01, sp-10)

`sp-01-specs-dashboard` (Section "Card Interaction") and `sp-10-specs-list` (Section "Card Click") define that clicking a Spec Card (outside the Spec ID) activates a "Spec Selection Mode and Run Creation flow" directly from the Specs Dashboard.

This behavior is **superseded**. Run creation now happens exclusively on the Runs Dashboard (`/runs`) via the Create Run Panel. Clicking a Spec Card on the Specs Dashboard no longer triggers a selection mode. The card click (outside the ID) has no special behavior — clean up any selection state, highlighted backgrounds, or left-border indicators associated with this flow.

---

### Spec Creation Branch & Depends-On Fields (sp-16)

`sp-16-token-counts-table-design` (Section 2 "Spec Creation — Branch & Depends-On Selection") defines that spec creation includes:

- A Branch field with a segmented control ("Existing branch" / "New branch name"), always visible
- A Depends-On searchable dropdown

This behavior is **superseded**:

- The Branch field is replaced by the mode selector ("From Branch" / "From Scratch"). In "From Branch" mode, the user selects an existing branch and the spec content is auto-detected. There is no "New branch name" free-text input — branch names are generated by the system when a Run is executed, based on the naming convention.
- The Depends-On field is removed from spec creation entirely. Dependencies will be managed through Run ordering, not during individual spec creation.

---

### Spec File Write on Create (sp-11, sp-09)

`sp-11-create-spec-with-file-and-figma` defines that creating a spec writes a `.spec` file to disk immediately.

This behavior is **superseded**. Spec files are now written to disk only at Run execution time, when the system writes them to the solution directory's `specs/` folder with the correct `depends_on` chain from the Run ordering.

---

### Figma Field

The Figma references field (defined in `sp-11-create-spec-with-file-and-figma`) remains stored in the database but is **removed from the Create Spec Panel form**. Figma data from branch-imported specs is preserved if present in the frontmatter. The Figma section continues to display in the Spec Detail Panel when data exists.

---

## 4. Spec Detail Panel — Commit History Scoping

### Intent

The commit timeline in the Spec Detail Panel (defined in `sp-15-spec-branch-commits`) currently shows the entire branch history. It must be scoped to show only commits that belong to the spec's own work — not inherited history from the parent branch.

---

### Commit Boundary

The commit timeline shows only commits that exist on the spec branch but not on its parent branch. The parent branch is determined from the branch naming convention:

- If the branch contains `-from-{depends_on_spec_id}`, the parent is the `depends_on` spec's branch
- If no dependency suffix is present, the parent is the repository's default branch (e.g. `main`)

The GitHub compare API provides exactly this: the commits that diverge from the parent. Commits from the parent branch history are excluded from the timeline and from the aggregated metrics summary.

---

## Notes

- Spec IDs remains a UUIDs auto-generated by the database, not derived from branch names. However it also support any string id.
