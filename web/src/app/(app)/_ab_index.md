## layout.test
- **Implementation:** layout.test
- **Summary:** Unit tests for the (app) layout component
- **Dependencies:**
  - web/src/app/(app)/layout.ab

## providers
- **Implementation:** providers
- **Summary:** Client-side React context providers wrapper for the (app) route group
- **Dependencies:**
  - web/src/store/auth.ab
  - web/src/store/space.ab

## space-guard
- **Implementation:** space-guard
- **Summary:** Client-side guard that enforces space selection before rendering protected app routes, with URL-based space resolution
- **Dependencies:**
  - web/src/hooks/queries/useSpaces.ab
  - web/src/store/space.ab

## space-guard.test
- **Implementation:** space-guard.test
- **Summary:** Unit tests for SpaceGuard component
- **Dependencies:**
  - web/src/app/(app)/space-guard.ab

---

## Subdirectories
- [create-space/](create-space/_ab_index.md) — Code in create-space
- [runs/](runs/_ab_index.md) — Code in runs
- [settings/](settings/_ab_index.md) — Code in settings
- [summary/](summary/_ab_index.md) — Code in summary
