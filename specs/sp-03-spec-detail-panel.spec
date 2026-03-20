---
id: sp-03-spec-detail-panel
sort: 10
depends_on: sp-01-specs-dashboard
---

# Spec: Spec Detail Panel

## Purpose

Define the panel that displays the full details of a specific Spec, including its pipeline execution history, status, steps, and cost breakdown.

## Entry Point

This panel is triggered from:
- Clicking on a **Spec ID** in a Spec Card on the Specs Dashboard Screen (`sp-01-specs-dashboard`)

## Panel: Spec Detail Panel

GIVEN I am on the Specs Dashboard screen

WHEN I click on a **Spec ID**

A **Spec Detail Panel** opens.

→ the panel slides in from the right side of the screen

### Panel Header

AT the top of the Spec Detail Panel
I SEE:

- **Spec ID** — the unique identifier of the Spec
- **Creation date** — when the Spec was created
- **Pipeline Status** — the current overall status of the Spec's pipeline execution

### Spec Content Section

AT the Spec Detail Panel
I SEE the original **Spec content / description** submitted when the Spec was created.

### Pipeline Execution Section

AT the Spec Detail Panel
I SEE the pipeline execution details for this Spec, including:

- **Number of iterations** — how many pipeline runs have been executed for this Spec
- **Inner steps** — the individual steps executed within the pipeline
- **Cost** — the total cost accumulated across all runs

### Inner Steps Detail

AT the inner steps section
I SEE a breakdown of each step in the pipeline, including:

- Step name
- Step status
- Step cost

### Actions

AT the Spec Detail Panel
I SEE the following actions:

- **Close** — closes the panel and returns to the Specs Dashboard Screen
