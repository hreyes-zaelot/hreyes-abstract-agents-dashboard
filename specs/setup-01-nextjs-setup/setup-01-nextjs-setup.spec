---
id: setup-01-nextjs-setup
sort: 1
---

# Spec: Project Setup — Next.js Application

## Purpose
Initialize the Next.js project structure with the foundational pages required by the application.
This is the first spec to run and must be completed before any design system or feature specs.

## Pages to Create

### Home Page (`/`)
The root page of the application.
* Display a welcome heading for the application
* Include a navigation link to the Design System page (`/design-system`)

### Design System Page (`/design-system`)
A dedicated page for rendering all design system components.
* Display a page heading: "Design System"
* This page will be progressively populated by subsequent design system specs (ds-01 through ds-09)
* Each component section added by later specs must be clearly labeled with the component name

## Notes
* Use the Next.js App Router (`app/` directory)
* Both pages must be functional and navigable before any design system specs are executed
* The link from the home page to `/design-system` must use the Next.js `Link` component
