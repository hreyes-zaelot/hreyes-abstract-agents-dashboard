---
id: sp-11-create-spec-with-file-and-figma
sort: 13
title: Create Spec — File Persistence and Figma References
depends_on: sp-10-specs-list
---

# Spec: Create Spec — File Persistence and Figma References

## Purpose

Update the Create Spec flow to:

1. Save each newly created spec as a `.spec` file on disk at `dashboard/specs/` with YAML frontmatter
2. Add a Figma references field to the Create Spec Panel so the user can attach zero or more Figma file links (each with a name and a URL)
3. Store Figma references in the database alongside the spec

---

## Panel: Create Spec Panel

### Figma Files Field

AT below the Spec content field
I SEE a section labeled:

> **Figma**

This section allows the user to attach Figma file references to the spec.

AT the top of the Figma section
I SEE a button labeled:

> **Add Figma file**

WHEN I click **Add Figma file**

→ a new Figma entry row is added below any existing rows

---

### Figma Entry Row

Each Figma entry row contains:

- A text input labeled **Name** — the display name for the Figma file (e.g. `"Hero"`, `"Login flow"`)
- A text input labeled **Link** — the Figma file URL
- A remove button **(×)** on the right side of the row

Each row must use a stable unique key (not array index) to avoid React reconciliation bugs when removing entries.

WHEN I click the remove button on a row

→ that Figma entry row is removed

---

### Figma Field Validation

The Figma section is optional — the user may submit the form with zero Figma entries.

WHEN a Figma entry row exists

→ both **Name** and **Link** must be filled in before the **Create** button becomes enabled
→ if either field in any row is empty, the Create button remains disabled

---

### Updated Form Validity Rule

The **Create** button is enabled only when ALL of the following are true:

- Title is not empty
- Spec content is not empty
- Every Figma entry row (if any) has both Name and Link filled in

---

## API: Create Spec

### Updated Request Payload

The `POST /specs` request body gains an optional `figma` field:

```json
{
  "title": "Favicon",
  "content": "Create and add a favicon to the project",
  "figma": [
    { "name": "Design overview", "url": "https://www.figma.com/design/abc123?node-id=1-1" },
    { "name": "Component states", "url": "https://www.figma.com/design/abc123?node-id=2-5" }
  ]
}
```

- `figma` is optional; omitting it or passing an empty array are both valid
- Each entry must have a non-empty `name` and a non-empty `url`

### Backend Schema Change

Add a `FigmaRef` model and update `CreateSpecRequest`:

```
FigmaRef:
  name: str (non-empty)
  url: str (non-empty)

CreateSpecRequest:
  title: str (min 1, max 255)
  content: str (min 1)
  figma: list[FigmaRef] | None = None
```

---

## Database

### Figma Column

`figma` **is stored in the database** as a JSON column on the `specs` table.

**DB schema change:** Add column `figma` of type JSON, nullable, defaulting to null.

**ORM model:** Add a `figma` JSON column to the `Spec` model.

**Repository:** `spec_repository.create()` accepts `figma` in the `spec_data` dict and persists it.

**Service:** `create_spec()` converts `payload.figma` to a list of dicts (or `None` if absent/empty) and includes it in `spec_data` before calling the repository.

**A new Alembic migration** must be created to add the `figma` column to the `specs` table. The migration must be reversible (upgrade adds the column, downgrade drops it).

---

## File Persistence

### Path Resolution

The path to the specs folder is controlled by a `SPECS_DIR` config setting read from the `SPECS_DIR` environment variable.

- **Monorepo default** (this project): `../specs` — the Flask app runs from `dashboard/api/`, so `../specs` resolves to `dashboard/specs/`
- **Non-monorepo default**: `specs` — resolves to `specs/` at the repo root

`SPECS_DIR` must be added to the app `Config` class alongside the other environment variables. The backend must resolve it to an absolute path using `os.path.abspath(SPECS_DIR)` at write time so the path is always unambiguous regardless of CWD.

### When to Write

WHEN a spec is successfully created in the database

→ the backend writes a `.spec` file to disk at:

```
<resolved SPECS_DIR>/<spec-id>.spec
```

Where `<spec-id>` is the ID assigned by the database upon creation.

The service reads `spec.figma` from the **saved ORM record** (not from the raw request payload) when building the file frontmatter.

---

### File Format

The YAML frontmatter includes **only the keys that have values**. Keys with null or empty values are omitted entirely — no empty keys.

Always present:
- `id` — the database-generated spec ID
- `title` — the title as submitted in the form

Conditionally present (only if non-null and non-empty):
- `depends_on` — omit if null or empty string (always omitted for now since creation does not accept this field)
- `figma` — omit if null or empty list; include as a YAML list of `{name, url}` entries

The backend must build the frontmatter as a Python dict (only populating non-empty keys), serialize it to YAML using the `PyYAML` library (`yaml.dump()`), then wrap the result between `---` delimiters. The spec content is written verbatim below the closing `---`, separated by a single blank line.

**Example — with figma entries:**

```
---
id: sp-42-favicon
title: Favicon
figma:
- name: Design overview
  url: https://www.figma.com/design/abc123?node-id=1-1
---

Create and add a favicon to the project
```

**Example — no figma (minimal frontmatter):**

```
---
id: sp-43-onboarding
title: Onboarding flow
---

Implement the onboarding flow for new users.
```

---

### File Write Failure

IF the file cannot be written to disk (e.g. permission error, disk full)

→ the spec is still created successfully in the database
→ the API returns the created spec as usual
→ the write error is logged internally at `warning` level
→ no error is surfaced to the user

---

## Notes

- The specs directory must exist before file writes are attempted; if it does not exist, the backend creates it (`os.makedirs(..., exist_ok=True)`)
- File names use the spec ID exactly as returned by the database (e.g. `sp-42-favicon.spec`)
- If a file with the same name already exists it is overwritten
- `PyYAML` must be added to the project dependencies if not already present
