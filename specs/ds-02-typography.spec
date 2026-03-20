---
id: ds-02-typography-spec
sort: 3
depends_on: ds-01-design-system
figma:
  - name: Typography
    url: https://www.figma.com/design/gYDThisbvPo4cR3edui6p4/Dashboard?node-id=15-659&t=YQl1GsiDnzIDSBrq-4
---

# Spec: Typography Components

## Purpose

Define a set of reusable typography components — one per type style. All text in the application must be rendered through these components. No hardcoded font-size, font-weight, or color values anywhere in the codebase.

## Type Styles

The system exposes exactly these 5 components, each with a fixed size and a default weight:

| Component   | Size  | Default Weight | Semantic Element | Usage                        |
|-------------|-------|----------------|------------------|------------------------------|
| `<Display>` | 52px  | Bold           | `h1`             | Hero text, platform name     |
| `<H1>`      | 32px  | Bold           | `h1`             | Page titles                  |
| `<H2>`      | 22px  | SemiBold       | `h2`             | Section headings             |
| `<Body>`    | 14px  | Regular        | `p`              | Default text, descriptions   |
| `<Label>`   | 11px  | SemiBold       | `span`           | Labels, captions, metadata   |

## Component API

Each component accepts:

- `children` — text or inline elements
- `weight?: "regular" | "medium" | "semibold" | "bold"` — overrides the default weight for that style
- `as?` — overrides the rendered HTML element (e.g. `<Body as="span">` for inline use)
- `className?` — additional utility classes

Weight override examples:
- Primary button text → `<Body weight="bold">`
- Chip text → `<Label>` (default semibold, no override needed)
- Nav link text → `<Body weight="semibold">`

## Color

All typography components must use `color: currentColor` so they inherit the text color from their parent. No hardcoded color values on the components themselves. Color is controlled by setting `color` on the parent or a wrapper — either via a Tailwind utility (`text-neutral-900`) or a CSS custom property.

## File Location

All 5 components live under:

```
src/components/atoms/Typography/
  Display.tsx
  H1.tsx
  H2.tsx
  Body.tsx
  Label.tsx
  index.ts       ← re-exports all 5
```

## CSS Tokens

The existing tokens in `globals.css` already cover the required sizes. Map each component to the correct token:

| Component   | Tailwind class  |
|-------------|-----------------|
| `<Display>` | `text-display`  |
| `<H1>`      | `text-h1`       |
| `<H2>`      | `text-h2`       |
| `<Body>`    | `text-sm`       |
| `<Label>`   | `text-label`    |

Weight utilities: `font-regular`, `font-medium`, `font-semibold`, `font-bold`.

Line heights: `leading-tight` for Display/H1/H2/Body, `leading-none` for Label.

## Retrofit Requirement

GIVEN the project already has components and pages using raw Tailwind text utilities directly:

The architect must replace every occurrence of inline typography utilities (`text-sm font-bold`, `text-label font-semibold`, etc.) with the appropriate typography component.

Components to update at minimum:
- `Button` — replace text utilities with `<Body weight="bold">` (primary) or appropriate weight per variant
- `Chip` — replace with `<Label>`
- `NavItem` — replace with `<Body weight="semibold">` (active) / `<Body>` (inactive)
- `UserAvatar` — replace with `<Label weight="bold">`
- `AvatarMenu` — replace all text instances with `<Body>` or `<Label>` at appropriate weights
- `Sidebar` brand name — replace with `<H1 weight="bold">`
- All page-level headings and body text

## Design System Page

The `/design-system` page typography section must:
- Render each component using its own component (not raw HTML/Tailwind)
- Show sample text alongside a metadata label showing the style name, size, and default weight
- Match the Figma layout
