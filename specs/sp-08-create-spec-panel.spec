---
id: sp-08-create-spec-panel
sort: 17
depends_on: sp-01-specs-dashboard
---

# Spec: Create Spec Panel

## Purpose

Allow users to create a new Spec from the Specs Dashboard Screen by opening a side panel containing the Spec creation form.

The panel provides fields to define:

- Spec title
- Spec content
- Spec owner
- Space context

Once completed, the user can create the Spec or cancel the action.

---

## Screen: Specs Dashboard Screen

### Create Spec Button

AT the filter row located between:

- the Metrics Container
- the Spec Cards Container

I SEE a button labeled:

> **Create**

WHEN I click the **Create** button

→ the Create Spec Panel opens

---

## Panel: Create Spec Panel

### Panel Behavior

The Create Spec Panel behaves as a side panel.

WHEN the panel opens

- it slides from the left side of the screen toward the center
- it occupies approximately one quarter of the screen width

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
I SEE a rich text editor labeled:

> **Spec**

This field allows the user to write the Spec description.

#### Text Editing Tools

The editor provides the following formatting actions:

- Text title
- Bold
- Italic
- Underline
- Strikethrough
- Code
- Subscript
- Superscript
- Bullet list
- Numbered list
- Link
- Link text
- Add images
- Insert tables

WHEN the user writes or edits content

→ the formatting tools modify the text accordingly

---

### Owner Field

AT below the Spec editor
I SEE a selectable field labeled:

> **Owner**

WHEN I click the Owner field

→ a dropdown opens
→ the dropdown displays all users belonging to the current Space

WHEN I select a user

→ the selected user becomes the Spec Owner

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

---

## Default Spec State

A newly created Spec is created with the following state:

> **Backlog**

---

## Panel Scrolling

WHEN the form content exceeds the panel height

→ the panel becomes vertically scrollable

This allows the user to access all form fields and actions.

---

## Notes

The logic for:

- assigning Specs to Runs
- processing Specs through the pipeline

is defined in separate specifications.
