---
id: sp-01-specs-dashboard
sort: 10
depends_on: sp-00-summary
---

# Spec: Specs Dashboard Screen

## Purpose

Provide a centralized view where users can see all Specs created within the current Space and monitor their status.

This screen allows users to:
- View the list of Specs
- Access the Spec Detail Panel
- Create new Specs

## Screen: Specs Dashboard Screen

### Main Elements

- Create Button
- Specs Container
- Spec Cards

---

## Create Button

GIVEN I am on the Specs Dashboard screen

AT the top of the screen, in the top left corner, above the Specs container
I SEE a button labeled:

> **Create**

WHEN I click **Create**

the Create Spec Panel opens.

*The behavior of this flow is defined in the specification: `sp-02-create-spec-flow`*

---

## Specs Container

AT the center section of the screen, below the Create button row
I SEE a container displaying the list of Specs.

This container shows all Specs created in the current Space.

Specs displayed in this container are created through the Create Spec Flow, defined in `sp-02-create-spec-flow`.

AT the Spec cards list
I SEE the cards ordered by creation date, with the most recently created Spec appearing at the top.

---

## Spec Cards

Each Spec is represented by a Spec Card.

Spec Cards are displayed in a vertical list, ordered by creation date, with the most recently created Spec appearing at the top.

### Spec Card Layout

Spec Cards are structured as a row of columns.

Each column represents a specific field related to the Spec.

The columns are aligned horizontally from left to right.

### Spec Card Columns

AT each Spec Card, from left to right
I SEE the following fields in this exact visual order:

1. **Spec ID**
2. **Pipeline Status**
3. **Number of iterations**
4. **Inner steps**
5. **Cost**
6. **Creation date**

---

## Spec ID Interaction

WHEN I click on a **Spec ID**

the Spec Detail Panel opens.

*The behavior of the Spec Detail Panel is defined in the specification: `sp-03-spec-detail-panel`*

---

## Spec Card Interaction

WHEN I click on a **Card**

the Spec Selection Mode and Run Creation flow is activated.

*The behavior of the Spec Selection Mode and Run Creation flow is defined in the specification: `sp-04-spec-selection-run`*
