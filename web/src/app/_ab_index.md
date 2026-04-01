## globals.css
- **Implementation:** globals.css
- **Summary:** Tailwind CSS v4 global stylesheet and design token entry point
- **Dependencies:** _none_

## globals.test
- **Implementation:** globals.test
- **Summary:** Unit tests for globals.css content validation
- **Dependencies:**
  - web/src/app/globals.css.ab

## layout
- **Implementation:** layout
- **Summary:** Root layout for the Next.js App Router
- **Dependencies:**
  - web/src/app/globals.css.ab

## layout.test
- **Implementation:** layout.test
- **Summary:** Unit tests for the root layout component
- **Dependencies:**
  - web/src/app/layout.ab

## page
- **Implementation:** page
- **Summary:** Root route (/) — redirects to /login
- **Dependencies:** _none_

## page.test
- **Implementation:** page.test
- **Summary:** Unit tests for the home page redirect behavior
- **Dependencies:**
  - web/src/app/page.ab

---

## Subdirectories
- [(app)/]((app)/_ab_index.md) — Code in (app)
- [(public)/]((public)/_ab_index.md) — Code in (public)
- [api/](api/_ab_index.md) — Code in api
- [design-system/](design-system/_ab_index.md) — Code in design-system
