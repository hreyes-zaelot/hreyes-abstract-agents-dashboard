---
id: ds-02-typography
sort: 3.5
depends_on: nav-01-sidebar
figma:
  - name: Typography
    url: https://www.figma.com/design/gYDThisbvPo4cR3edui6p4/Dashboard?node-id=15-659&t=YQl1GsiDnzIDSBrq-4
---

# Spec: Typography — Correction

## Purpose
The typography styles implemented in the initial design system were incorrect.
This spec defines the exact, authoritative type styles for the platform and requires the architect to update all existing code to use them.

## Type Styles

The system must implement exactly these 5 type styles and no others:

| Style   | Size  | Weight    | Usage                        |
|---------|-------|-----------|------------------------------|
| Display | 52px  | Bold      | Hero text, platform name     |
| H1      | 32px  | Bold      | Page titles                  |
| H2      | 22px  | SemiBold  | Section headings             |
| Body    | 14px  | Regular   | Default text, descriptions   |
| Label   | 11px  | SemiBold  | Labels, captions, metadata   |

## Implementation Requirements

Each style must be defined as a CSS class or token so all components reference it consistently — no hardcoded font values anywhere in the codebase.

## Retrofit Requirement

GIVEN the project already has existing components and pages built (design system page, navigation sidebar, and any other implemented screens)

The architect must update all existing components and pages to use these corrected type styles.

This includes but is not limited to:
- The `/design-system` page typography section
- Navigation sidebar labels
- Any headings, body text, or labels already rendered on screen

## Page Integration

The `/design-system` page must display all 5 type styles with a sample text string and their name, size, and weight shown as a label on the right — matching the layout visible in Figma.
