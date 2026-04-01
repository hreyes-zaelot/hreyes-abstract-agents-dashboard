---
id: run-01-space-and-settings
title: Space Configuration & Settings Page Improvements
sort: 103
depends_on: sp-16-token-counts-table-design
---

# Spec: Space Configuration & Settings Page Improvements

## Purpose

Introduce the Space concept as a configured project environment and improve the Settings page visual quality. A Space holds the project configuration: the solution directory path, the path to the architect entry point, the environment activation command, and the GitHub connection.

---

## 1. Space

### Intent

A Space represents the project environment where the system operates. Every user belongs to one or many Spaces which can be selected in once logged in in the navbar. A Space holds:

- A **name** — human-readable project identifier
- A **solution directory** — the filesystem absolute path to the target project. This is the first positional argument passed to the architect pipeline.
- A **pipeline architect path** — the absolute filesystem abosolute directory path containting the abstract agent files that is used to run specs. The future subprocess invoked by the backend needs this to locate the scripts.
- An **environment activation command** — a shell command that activates the correct Python environment before running the pipeline (e.g. `source venv/bin/activate`). Default: `source venv/bin/activate`. 

These values, together with the GitHub connection, form the complete Space configuration.

---

## 2. Space Lifecycle & Navigation

### First Space — Post-Login

GIVEN a user has just logged in or created an account
AND the user does not belong to any Space

→ the user is redirected to a Space creation flow instead of the default dashboard
→ the user must provide at minimum a Space name
→ upon creation, the user is assigned to the new Space and it becomes the active Space
→ the user is then redirected to the default dashboard screen

Until a Space exists, the user cannot access Specs, Runs, or Settings.

---

### Creating Additional Spaces

GIVEN a user is logged in and has at least one Space

→ the user can create additional Spaces from the Space selector in the navbar
→ creating a new Space follows the same flow as the first Space creation
→ the newly created Space becomes the active Space

---

### Space Selector — Navbar

GIVEN a user is logged in and belongs to one or more Spaces

AT the navbar (avatar menu area defined in `nav-01-sidebar`)

I SEE the current Space name displayed

WHEN I interact with the Space selector

→ I see a list of all Spaces the user belongs to
→ I can select a different Space to switch to
→ I see an option to create a new Space

WHEN I select a different Space

→ the active Space changes
→ all dashboard content (Specs, Runs, Settings) reloads to reflect the selected Space
→ the Space name in the navbar updates

---

### Space Scoping

All data in the system is scoped to the active Space:

- **Specs** — only Specs created within the active Space are visible on the Specs Dashboard. New Specs are created within the active Space.
- **Runs** — only Runs belonging to the active Space are visible on the Runs Dashboard. New Runs are created within the active Space.
- **Settings** — the Settings page shows and edits the configuration of the active Space (solution directory, pipeline entry point, environment activation command, GitHub connection).

Switching Spaces changes the entire dashboard context.

---

### Space Membership

A Space has one or more members. Only users who are members of a Space can:

- View the Space in their Space selector
- Access the Specs, Runs, and Settings within that Space
- Create or modify resources within that Space

A user who creates a Space is automatically a member of that Space.

---

## 3. Settings Page — Rename & Restructure

### Section Rename

The Settings page section previously labeled "GitHub Integration" (defined in `sp-13-github-pipeline-status`) is renamed to **Space Settings**. The section nav label and heading update accordingly.

---

### Space Fields

GIVEN I am on the Settings page

AT the section content area, above the GitHub connection card

I SEE the Space configuration fields:

**Space Name**

A text input showing the current Space name. Editable.

**Solution Directory**

A text input showing the current `solution_dir` path. Editable.

Below the field, help text in muted style:

> The filesystem path to the target project. The architect pipeline runs against this directory.

**Pipeline Entry Point**

A text input showing the absolute path to the architect folder. Editable.

Below the field, help text in muted style:

> Absolute path to the architect main.py file (e.g. `/home/user/abstract-agents`).

**Environment Activation Command**

A text input showing the shell command to activate the pipeline's Python environment. Editable. Default value: `source venv/bin/activate`.

Below the field, help text in muted style:

> Shell command to activate the Python environment before running the pipeline. Executed in the same directory as the pipeline entry point.

Below all Space fields, a **Save** button.

WHEN I click **Save**

→ the Space settings are persisted
→ a brief success indicator appears

---

### GitHub Connection

Below the Space fields, the existing GitHub connection card and repository selection remain as defined in `sp-13-github-pipeline-status`, with the visual fixes described in Section 4.

---

## 4. Settings Page — Visual Quality & Component Consistency

### Intent

The existing Settings page has visual quality issues that must be fixed: poor spacing, inconsistent component usage, and low text contrast. These fixes apply to the entire Settings page including all fields and the GitHub connection section.

---

### Spacing & Layout

GIVEN I am on the Settings page

AT the section navigation (left column)

→ section links must have comfortable padding and clear visual separation
→ the active section indicator must be clearly visible

AT the section content area (right column)

→ the content area must have generous padding on all sides
→ section headings must have breathing room below them
→ form fields must have clear vertical spacing between them
→ cards (connection card, status card) must have adequate internal padding
→ help text must be clearly spaced from its associated field

---

### Text Contrast

GIVEN I am on the Settings page

→ all text must be readable against its background
→ primary text (headings, values, labels) must have strong contrast
→ secondary text (help text, descriptions, status labels) must be clearly legible, not invisible or near-invisible
→ the section navigation text must be readable in both active and inactive states

---

### Repository Dropdown

GIVEN I am on the Settings page
AND I have connected my GitHub account

AT the Repository selection

→ the repository selector must use the same custom searchable dropdown component used elsewhere in the application (as defined in `sp-16-token-counts-table-design`)
→ it must NOT be a browser-native select element
→ it must support search/filter, keyboard navigation, and outside-click-to-close
→ the dropdown must be visually consistent with other dropdowns in the system

---

## Notes

- The `environment_activation_command` defaults to `source venv/bin/activate` — this assumes the venv is relative to the pipeline entry point's parent directory. The command is executed via shell (`bash -c`) before invoking the pipeline.
- The `pipeline_entry_point` must be an absolute path because the Flask API process may run from a different working directory than where the architect lives
- The Settings page visual fixes apply retroactively to all existing Settings content
