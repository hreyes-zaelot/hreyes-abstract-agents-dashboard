---
id: run-05-standards-review-and-fixes
title: Standards Review & Code Fixes
sort: 107
depends_on: run-04-system-review-and-e2e-update
---

# Spec: Standards Review & Code Fixes

## Purpose

The agent standards have been updated with fixes for page refresh bugs, hydration problems, modal rendering issues, and bash E2E script conventions. This spec reviews the entire project against the updated standards, fixes any non-conformant code, and updates E2E specs to follow the latest conventions.

---

## 1. Code Review Against Updated Standards

### Intent

Walk through all `.ab` files and their generated code. Identify and fix issues related to the updated standards.

GIVEN the current technology skills and translation conventions

FOR each component and page in the project:

→ verify defensive data access — nested API data must use fallbacks (`?? []`, `?? ''`) so page refresh with empty query caches does not crash
→ verify modals and dialogs use the native `<dialog>` element with `showModal()`/`close()` API — no manual backdrop or portal-based workarounds
→ verify hydration safety — server-rendered HTML must match the initial client render; dynamic-only values (cookies, localStorage, timestamps) must read inside `useEffect`, not during render
→ fix any bugs, visual artifacts, or standards drift found

---

## 2. E2E Standards Alignment

### Intent

The E2E testing conventions have been updated. All `.spec.sh.ab` files and their generated `.spec.sh` scripts must conform to the latest patterns.

GIVEN the current E2E standards in the translate skill

FOR each E2E test in the project:

→ verify scripts are pure bash using `pwcli` commands only — no `@playwright/test`, no TypeScript imports, no test-runner DSL
→ verify every dynamic assertion uses `pwcli_wait_for` instead of raw `pwcli eval`
→ verify absent-element checks follow the standard patterns — orphan modals, stale toasts, loading spinners, error banners, and browser console errors (hydration mismatches, runtime crashes)
→ verify absent-element placement rules — modal/toast checks before interaction, spinner/error checks after content confirmation
→ verify scenario structure uses ordered functions with `FAILED` flag and teardown that always runs
→ update, add, or delete `.spec.sh.ab` files and regenerate `.spec.sh` scripts as needed

---

## 3. Acceptance Criteria

### AC1 — Defensive data access on refresh

GIVEN a page that fetches data from the API
WHEN the user refreshes the browser and query caches are empty
THEN the page renders without crashing
AND nested data access uses fallbacks for undefined properties

### AC2 — Modal and dialog rendering

GIVEN a component that displays a modal or dialog
WHEN the dialog is triggered
THEN it uses the native `<dialog>` element with `showModal()`/`close()` API
AND no orphan modals remain after dismissal

### AC3 — Hydration consistency

GIVEN any server-rendered page
WHEN the page hydrates on the client
THEN there are zero hydration mismatch warnings in the browser console
AND dynamic values sourced from cookies or local storage are read inside `useEffect`

### AC4 — E2E scripts follow bash conventions

GIVEN any `.spec.sh` E2E test script
WHEN the script is reviewed
THEN it is a pure bash script sourcing `playwright-wrapper.sh`
AND it uses `pwcli` commands exclusively
AND every dynamic assertion uses `pwcli_wait_for`

### AC5 — E2E absent-element checks complete

GIVEN any `.spec.sh.ab` E2E spec
WHEN translated to a `.spec.sh` script
THEN absent-element checks cover: orphan modals, stale toasts, loading spinners, error banners, and browser console errors
AND placement rules are respected (modals/toasts before interaction, spinners/errors after content)

### AC6 — Existing behavior preserved

GIVEN the project has existing functionality
WHEN standards fixes are applied
THEN all existing features continue to work as specified by their original specs
AND all unit tests pass
AND all E2E tests pass

---

## Notes

- This is a quality and alignment pass — no new features are introduced
- The updated standards in the translation and review skills are the single source of truth
- Focus areas: page refresh resilience, hydration safety, modal lifecycle, E2E bash conventions
