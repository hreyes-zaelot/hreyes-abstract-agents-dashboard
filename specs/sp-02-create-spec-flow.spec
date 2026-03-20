---
id: sp-02-create-spec-flow
sort: 9
depends_on: sp-01-specs-dashboard
---

# Spec: Create Spec Flow

## Purpose

Define the flow that allows users to create a new Spec within the current Space.

This flow is triggered from the Specs Dashboard Screen when the user clicks the **Create** button.

## Entry Point

This flow is initiated from:
- The **Create** button on the Specs Dashboard Screen (`sp-01-specs-dashboard`)

## Panel: Create Spec Panel

GIVEN I am on the Specs Dashboard screen

WHEN I click the **Create** button

A **Create Spec Panel** opens.

### Panel Fields

AT the Create Spec Panel
I SEE a form to define the new Spec.

The form includes the following fields:

- **Title** — the Spec title
- **Spec content / description** — the specification text that defines what the agent pipeline should implement

### Actions

AT the bottom of the Create Spec Panel
I SEE the following actions:

- **Create** — creates the Spec and adds it to the Specs container
- **Cancel** — closes the panel without creating a Spec

WHEN I click **Create**

- The Spec is created in the current Space
- The Create Spec Panel closes
- The new Spec Card appears at the top of the Specs container (most recently created)
- The new Spec Card shows an initial **Pipeline Status**

WHEN I click **Cancel**

- The Create Spec Panel closes
- No Spec is created
- The Specs container remains unchanged
