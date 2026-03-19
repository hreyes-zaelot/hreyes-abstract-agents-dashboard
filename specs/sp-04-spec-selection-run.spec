---
id: sp-04-spec-selection-run
sort: 13
depends_on: sp-03-spec-detail-panel
---

# Spec: Spec Selection Mode and Run Creation Flow

## Purpose

Define the interaction mode that allows users to select one or more Specs from the Specs Dashboard and trigger a new pipeline run for the selected Specs.

## Entry Point

This flow is triggered from:
- Clicking on a **Spec Card** (not the Spec ID) on the Specs Dashboard Screen (`sp-01-specs-dashboard`)

## Spec Selection Mode

GIVEN I am on the Specs Dashboard screen

WHEN I click on a **Spec Card**

The **Spec Selection Mode** is activated.

### Visual Feedback

WHEN Spec Selection Mode is active
I SEE a visual indicator on the clicked Spec Card showing it is selected.

The Specs Container enters selection mode, signaling to the user that multiple Specs can be selected.

### Selecting Multiple Specs

WHEN Spec Selection Mode is active

WHEN I click on additional Spec Cards
Each clicked card is added to the selection.

I SEE each selected Spec Card visually marked as selected.

### Deselecting a Spec

WHEN a Spec Card is already selected

WHEN I click on it again
The Spec Card is deselected and removed from the selection.

### Exiting Selection Mode

WHEN all selected Spec Cards are deselected
The Spec Selection Mode is deactivated and the Specs Container returns to its default state.

---

## Run Creation Flow

GIVEN one or more Spec Cards are selected in Spec Selection Mode

AT the Specs Dashboard screen
I SEE a **Run** action available (e.g., a Run button or action bar that appears when at least one Spec is selected).

WHEN I trigger the **Run** action

A new pipeline **Run** is created for each selected Spec.

### Post-Run Behavior

WHEN the Run is successfully created:

- The Spec Selection Mode is deactivated
- The selected Spec Cards are deselected
- The **Pipeline Status** on each affected Spec Card updates to reflect the new run in progress
