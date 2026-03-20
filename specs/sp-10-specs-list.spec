---
id: sp-10-specs-list-v2
sort: 12
title: Specs List v2 — Dual-Source with Completed Index Status
depends_on: sp-09-create-spec-panel
---

# Spec: Specs List v2

## Purpose

Update the Specs List to aggregate spec data from two sources — the database and the `.spec` files on disk — and determine each spec's status from the completed specs index file rather than the database status field.

---

## Data Sources

### Source 1: Database

The existing `GET /specs` endpoint returns specs stored in the database, including pipeline execution data (iterations, inner steps, cost, created date).

### Source 2: Specs Folder

The `/dashboard/specs/` directory contains `.spec` files. Each file has YAML frontmatter followed by markdown content:

```
---
id: <spec-id>
title: <title>
sort: <integer>
depends_on: <spec-id>  (optional)
---
<markdown content>
```

A new backend endpoint reads all `.spec` files from this folder and returns each file's `id` and `title`. If the frontmatter does not contain a `title` field, the title is derived from the first Markdown `H1` heading in the file body. If neither is present, the filename (without extension) is used as the title.

### Source 3: Completed Specs Index

The file `dashboard/.architect/completed_specs.json` contains a JSON array of spec IDs that have been marked as completed by the pipeline.

```json
["a1b2c3d4-...", "e5f6g7h8-...", "i9j0k1l2-..."]
```

Each entry is the UUID of a completed spec.

A new backend endpoint reads and returns the contents of this file. If the file does not exist, it returns an empty array.

---

## New Backend Endpoints

### GET /specs/folder

Returns specs parsed from the `/dashboard/specs/` directory.

**Response:**
```json
[
  { "id": "a1b2c3d4-...", "title": "Specs Dashboard Screen" },
  { "id": "e5f6g7h8-...", "title": "Create Spec Panel v2" }
]
```

- Requires authentication (`@jwt_required`)
- Returns an empty array if the folder is missing or unreadable
- Files that cannot be parsed are silently skipped

### GET /specs/completed

Returns the list of completed spec IDs from `dashboard/.architect/completed_specs.json`.

**Response:**
```json
["a1b2c3d4-...", "e5f6g7h8-..."]
```

- Requires authentication (`@jwt_required`)
- Returns an empty array if the file does not exist

---

## Merging Logic

GIVEN the frontend has fetched data from all three sources

→ the frontend builds a single unified list of specs, keyed by spec ID
→ each unique spec ID appears exactly once in the list

**Merge rules (in priority order):**

1. If a spec ID exists in **both** the DB and the folder → use the DB record (richer data); the folder entry provides no additional fields
2. If a spec ID exists **only in the DB** → include it with all available DB fields
3. If a spec ID exists **only in the folder** → include it with only `id` and `title`; all other fields are absent

---

## Status Derivation

GIVEN the frontend has loaded the completed specs index

FOR every spec in the merged list:

→ if the spec's `id` is present in the completed specs array → its `pipeline_status` is displayed as **done**
→ if the spec's `id` is NOT present in the completed specs array → its `pipeline_status` is displayed as **backlog**

This applies to all specs regardless of their origin (DB or folder).

> The `pipeline_status` field from the DB is overridden by the completed specs index for display purposes.

---

## Spec Card

Each row in the Specs List represents one spec from the merged list.

### Columns

| Column | Source | Shown when absent |
|--------|--------|-------------------|
| ID | Always available | — |
| Pipeline Status | Always (from completed index) | — |
| Iterations | DB only | `—` |
| Inner Steps | DB only | `—` |
| Cost | DB only | `—` |
| Created | DB only | `—` |

WHEN a spec originates from the folder only (no DB record)

→ the Iterations, Inner Steps, Cost, and Created columns display a dash (`—`)

---

## Spec Card Interactions

### Spec ID Click

WHEN I click the **Spec ID**

→ the Spec Detail Panel opens for that spec

GIVEN the spec exists only in the folder (not in the DB)

→ the Spec Detail Panel is not available
→ clicking the Spec ID has no effect

---

### Card Click (Selection)

WHEN I click anywhere on the **Card** (outside the Spec ID)

→ the Spec Selection Mode is activated (as defined in a separate specification)

GIVEN the spec exists only in the folder (not in the DB)

→ the card is not selectable
→ clicking the card has no effect

---

## Specs List Ordering

GIVEN I am viewing the Specs List

AT the Specs container
I SEE cards ordered as follows:

1. Specs that exist in the **DB** appear first, ordered by creation date (most recent at the top)
2. Specs that exist **only in the folder** appear below the DB specs, ordered by their `sort` value (ascending); if no `sort` value is present, they appear in filename alphabetical order

---

## Loading Behavior

GIVEN the frontend is fetching data from the three sources

→ the existing loading state is shown while any of the three fetches are in progress
→ if the folder or completed index endpoints fail, the list degrades gracefully:
  - if `GET /specs/folder` fails → show only DB specs; no error is surfaced to the user
  - if `GET /specs/completed` fails → all specs display `pipeline_status` as **backlog**; no error is surfaced to the user
  - if `GET /specs` (DB) fails → show the existing error state

---

## Notes

- The `GET /specs/folder` and `GET /specs/completed` endpoints are read-only and do not require the `space_id` claim
- The completed specs index is managed by the pipeline, not by the user
- Infinite scroll applies only to the DB-sourced portion of the list; folder-only specs are loaded all at once since the full list is small
