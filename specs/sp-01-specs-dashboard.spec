---
id: sp-01-specs-dashboard
title: Specs Dashboard Screen
sort: 8
depends_on: sp-00-summary
---

# Spec: Specs Dashboard Screen

## Purpose

Provide a centralized view where users can see all Specs created within the current Space and monitor their status.

This screen allows users to:

- View the list of Specs
- Access the Spec Detail Panel
- Create new Specs

---

## Data Model

### Spec

| Field | Type | Notes |
|-------|------|-------|
| `id` | UUID | Primary key, auto-generated |
| `title` | VARCHAR | Required |
| `content` | TEXT | Required. The specification text |
| `figma` | JSON (nullable) | Figma file references |
| `sort` | INTEGER (nullable) | Display ordering |
| `depends_on` | VARCHAR (nullable) | ID of another Spec this depends on |
| `owner_id` | UUID FK → users | Auto-set from the authenticated user on creation |
| `created_at` | TIMESTAMP | Auto-set on creation |

> `pipeline_status`, `iteration_count`, `inner_steps_count`, and `cost` are derived from related pipeline run records — they are not stored on the Spec.

### Pipeline Status

A Spec's status reflects its pipeline execution lifecycle. There is ONE unified status field (`pipeline_status`); there is no separate workflow status. The possible values are:

| Value | Meaning |
|-------|---------|
| `backlog` | Default on creation — no pipeline run has started yet (`pipeline_status` is `null` in the backend; displayed as `backlog`) |
| `in_progress` | Pipeline is currently running |
| `ready` | Pipeline completed successfully; output awaiting review |
| `done` | Pipeline output accepted |
| `failed` | Pipeline encountered an error |

When a Spec is created, `pipeline_status` is `null`. The frontend renders `null` as `"backlog"`.

---

## Spec Card

### Layout

GIVEN I am looking at a Spec Card

AT the card
I SEE a horizontal row of columns, aligned from left to right in this exact order:

1. **Spec ID**
2. **Pipeline Status**
3. **Number of iterations**
4. **Inner steps**
5. **Cost**
6. **Creation date**

---

### Spec ID Interaction

WHEN I click on the **Spec ID**

→ the Spec Detail Panel opens

*The behavior of the Spec Detail Panel is defined below in this specification.*

---

### Card Interaction

WHEN I click anywhere on the **Card** (outside the Spec ID)

→ the Spec Selection Mode and Run Creation flow is activated

*The behavior of the Spec Selection Mode and Run Creation flow will be defined in a separate specification.*

---

### Selection State

WHEN a Spec Card is selected

→ the card displays a highlighted background
→ a colored indicator appears on the left border of the card

---

## Specs List

### Container

GIVEN I am on the Specs Dashboard screen

AT the center section of the screen, below the filter row
I SEE the Specs container displaying the list of Specs.

This container shows all Specs created in the current Space.

AT the Specs container
I SEE the cards ordered by creation date, with the most recently created Spec appearing at the top.

---

### Infinite Scroll

WHEN the number of Specs exceeds the visible area of the container

→ additional Specs load automatically as the user scrolls down

---

## Spec Detail Panel

### Opening the Panel

GIVEN I am on the Specs Dashboard screen

WHEN I click on a **Spec ID**

→ a Spec Detail Panel opens
→ the panel slides in from the right side of the screen

---

### Panel Header

AT the top of the Spec Detail Panel
I SEE:

- **Spec ID** — the unique identifier of the Spec
- **Creation date** — when the Spec was created
- **Pipeline Status** — the current status of the Spec's pipeline execution

AT the right side of the header, aligned to the right margin
I SEE a close button **(X)**

WHEN I click the close button

→ the Spec Detail Panel closes
→ the Specs Dashboard returns to its default state

---

### Spec Content Section

AT the Spec Detail Panel, below the header
I SEE the original **Spec content / description** submitted when the Spec was created.

---

### Pipeline Execution Section

AT the Spec Detail Panel, below the Spec Content
I SEE the pipeline execution details for this Spec, including:

- **Number of iterations** — how many pipeline runs have been executed for this Spec
- **Total cost** — the accumulated cost across all runs

---

### Inner Steps Section

AT the inner steps section
I SEE a breakdown of each step executed within the pipeline:

- Step name
- Step status
- Step cost

---

## Create Spec

### Create Button

GIVEN I am on the Specs Dashboard screen

AT the filter row located between the Metrics Container and the Specs container
I SEE a button labeled:

> **Create**

WHEN I click **Create**

→ the Create Spec Panel opens

---

### Create Spec Panel

WHEN the Create Spec Panel opens

- it slides in from the right side of the screen
- it occupies approximately one half of the screen width

IF the form content exceeds the visible height

→ the panel becomes vertically scrollable

---

### Panel Header

AT the top of the Create Spec Panel
I SEE the header:

> **Create Spec**

AT the right side of the header
I SEE a close button **(X)**

WHEN I click the close button

→ the Create Spec Panel closes
→ no Spec is created

---

### Title Field

AT the Create Spec Panel
I SEE an input field labeled:

> **Title**

WHEN I click inside the Title field

→ I can type the Spec title

---

### Content Field

AT below the Title field
I SEE a rich text editor labeled:

> **Spec**

This field allows the user to write the Spec description and requirements.

---

### Action Buttons

AT the bottom-right corner of the Create Spec Panel
I SEE two buttons:

- **Cancel**
- **Create**

---

#### Cancel

WHEN I click **Cancel**

→ the Create Spec Panel closes
→ no Spec is created
→ the Specs container remains unchanged

---

#### Create

WHEN I click **Create**

→ a new Spec is created in the current Space
→ the `owner_id` is automatically set to the authenticated user
→ the Spec is created with `pipeline_status` as `null` (displayed as **backlog** on the frontend)
→ the Create Spec Panel closes
→ the new Spec Card appears at the top of the Specs container

---

## Notes

The logic for:

- selecting Specs and creating Runs
- processing Specs through the pipeline

will be defined in a separate specification.
