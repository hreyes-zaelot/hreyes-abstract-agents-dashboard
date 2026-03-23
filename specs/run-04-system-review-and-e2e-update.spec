---
id: run-04-system-review-and-e2e-update
title: System Review, Bug Fixes & E2E Standards Update
sort: 106
depends_on: run-03-runs-dashboard
---

# Spec: System Review, Bug Fixes & E2E Standards Update

## Purpose

Review all specs in dependency order — check the `.ab` files, generated code, and tests for each. Fix any bugs found. Update e2e tests to align with the latest standards and to actually catch the classes of bugs described below.

---

## 1. Spec Dependency Audit

### Intent

Walk through every spec in the project sorted by dependency chain. For each spec, verify that the `.ab` files, the generated code, and the associated tests are consistent and correct.

GIVEN the full set of specs ordered by their `depends_on` chain

FOR each spec in dependency order:

→ verify the `.ab` files accurately reflect the spec's intent
→ verify the generated code matches the `.ab` files
→ verify tests cover the spec's described behaviors
→ fix any bugs, inconsistencies, or drift found

### Specific Bug Patterns to Check

The following categories of bugs have been observed in this codebase and MUST be actively checked for:

#### A. Elements visible when they should be hidden

Native HTML elements like `<dialog>` rely on the browser's default `display: none` to stay hidden when not open. If the generated code sets an inline `display` property (e.g. `display: flex`) on these elements, it overrides the native behavior and the element becomes permanently visible in the page flow — even when it should be closed. Look for any element that is always present in the DOM and always visible regardless of its open/closed state.

#### B. State not properly scoped or reset

When a parent component manages open/close state for multiple children (e.g. a detail panel and a modal), closing the parent should also reset the child's state. Look for orphan state: a modal that stays open after the panel that triggered it is dismissed, or state that leaks across sibling components.

#### C. useEffect dependency arrays missing reactive values

When a `useEffect` hook should fire on data changes (e.g. auto-scrolling when new content arrives), verify its dependency array includes the actual data that changes — not just boolean flags.

#### D. Workarounds in tests masking real bugs

If a test contains a workaround for a UI bug (e.g. "close modal if open because it renders with display:flex"), that workaround is masking a bug in the application code. The workaround must be removed and the underlying bug fixed in the `.ab` file instead.

---

## 2. E2E Standards Alignment

### Intent

The e2e testing standards have been updated. All existing e2e specs (`.spec.sh.ab` files) and their generated test files must be updated to conform to the current standards.

GIVEN the current e2e standards and templates

FOR each e2e test in the project:

→ update, add or delete the `.spec.sh.ab` file to follow the latest e2e conventions
→ ensure the generated `.spec.sh` test file reflects the updated `.spec.sh.ab`

### E2E Coverage Gaps to Address

E2e scenarios that interact with pages containing overlay elements (modals, dialogs, side panels) MUST include **absent-element checks** to verify that overlays not triggered by the scenario are NOT visible. For example:

- After navigating to the runs page, assert that the log viewer modal is NOT present in the DOM
- After closing a detail panel, assert that any modal that was triggered from it is also closed
- After any page navigation, assert no orphan overlays are blocking the viewport

These checks prevent the class of bugs where elements are always rendered/visible due to styling or state management issues.

---

## Notes

- This is a quality and alignment pass — no new features are introduced
- The e2e standards that have been updated are the primary driver for the test-side changes
- The bug patterns in Section 1 are not hypothetical — they have been observed in this codebase and must be actively hunted
