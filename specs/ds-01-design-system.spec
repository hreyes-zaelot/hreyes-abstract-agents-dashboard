---
id: ds-01-design-system
sort: 2
depends_on: setup-01-nextjs-setup
figma:
  - name: Design System
    url: https://www.figma.com/design/gYDThisbvPo4cR3edui6p4/Dashboard?node-id=15-659&t=9CGJBez70BhS9kKs-4
---

# Spec: Design System

## Purpose
Establish the full design system foundation for the platform.
This spec implements all core visual tokens and reusable UI primitives in a single pass, in the following order:
1. Colors
2. Typography
3. Borders
4. Buttons
5. Chips

## Design Source
All components must be implemented based on the following Figma file:
Figma Link: https://www.figma.com/design/gYDThisbvPo4cR3edui6p4/Dashboard?node-id=15-659&t=9CGJBez70BhS9kKs-4

## Components to Create

### 1. Colors
- Define all color tokens (primary, secondary, background, surface, border, text, success, warning, error, disabled, hover, active)
- Each color must support variations defined in Figma
- All UI components must reference these tokens instead of hardcoded values

### 2. Typography
- Define all type styles (headings H1–H6, body, labels, captions, code/monospace)
- Each style must be a reusable token or CSS class

### 3. Borders
- Define border radius tokens and border width/style tokens
- Cover all border variants used across the system (e.g. none, sm, md, lg, full/pill)

### 4. Buttons
- Primary button
- Secondary button
- Tertiary button
- Icon button
- Disabled button
- Loading button

### 5. Chips
- Default chip
- Selected chip
- Deselectable chip
- Disabled chip
- Status chip

## Page Integration
All tokens and component variants must be rendered and visible on the `/design-system` page, each labeled with its name and key properties.

## Notes
Implement all items in the order listed above. Each section depends on the tokens defined in the previous section.
