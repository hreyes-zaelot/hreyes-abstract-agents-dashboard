---
id: sp-09-create-spec-panel-v2
sort: 11
depends_on: sp-02-create-spec-flow
---

# Spec: Create Spec Panel v2

## Purpose

Update the Create Spec Panel with a wider layout that opens from the right, a markdown-focused editor, removal of the owner field, a defined set of spec statuses, and automatic file creation when a spec is saved.

---

## Screen: Specs Dashboard Screen

### Create Spec Button

AT the filter row located between:

- the Metrics Container
- the Specs container

I SEE a button labeled:

> **Create**

WHEN I click the **Create** button

→ the Create Spec Panel opens from the right

---

## Panel: Create Spec Panel

### Panel Behavior

The Create Spec Panel behaves as a side panel.

WHEN the panel opens

- it slides in from the **right** side of the screen
- it occupies approximately **one half** of the screen width

IF the content exceeds the visible height

→ the panel becomes vertically scrollable

---

### Panel Header

AT the top of the panel
I SEE a header row

AT the left side of the header
I SEE the text:

> **Create Spec**

AT the right side of the header, aligned to the right margin
I SEE a close button **(X)**

WHEN I click the close button

→ the Create Spec Panel closes
→ no Spec is created

---

### Space Context

AT below the header
I SEE a row displaying the current Space name

This field indicates the Space where the Spec will be created.

The value is **read-only**.

---

### Title Field

AT below the Space name
I SEE an input field labeled:

> **Title**

WHEN I click inside the field

→ I can type the Spec title

---

### Spec Field

AT below the Title field
I SEE a text editor labeled:

> **Spec**

This field uses Markdown formatting.

#### Toolbar

The editor toolbar provides only the following formatting options:

- Heading
- Bold
- Italic
- Strikethrough
- Code
- Code block
- Bullet list
- Numbered list
- Link
- Blockquote

No other formatting options are available.

WHEN I use a formatting option

→ the selected text is formatted accordingly

---

### Owner Field

The Owner field is not present in the form.

WHEN a Spec is created

→ the logged-in user is automatically set as the owner

---

### Action Buttons

AT the bottom-right corner of the panel
I SEE two buttons:

- **Cancel**
- **Create**

#### Cancel Button

WHEN I click **Cancel**

→ the panel closes
→ no Spec is created

#### Create Button

WHEN I click **Create**

→ the system creates a new Spec
→ the Spec is associated with the current Space
→ the Spec appears in the Specs Dashboard

The **Create** button is disabled unless both Title and Spec content / description are filled in.

---

## Pipeline Status

Every Spec has a `pipeline_status` that reflects its pipeline execution lifecycle. A newly created Spec has `pipeline_status` set to `null`, which the frontend renders as **backlog**.

The available statuses are:

| Value | Meaning |
|---|---|
| `backlog` | Default on creation — no pipeline run has started yet (`pipeline_status` is `null` in the backend; displayed as `backlog`) |
| `in_progress` | Pipeline is currently running |
| `ready` | Pipeline completed successfully; output awaiting review |
| `done` | Pipeline output accepted |
| `failed` | Pipeline encountered an error |

---

## File Creation

WHEN a Spec is created

→ the system saves the Spec to the database
→ the system also creates a spec file on disk using the Spec's identifier as part of the filename
→ the file contains the Spec content as written by the user

IF the file cannot be written

→ the Spec is still created successfully
→ the error is recorded internally
