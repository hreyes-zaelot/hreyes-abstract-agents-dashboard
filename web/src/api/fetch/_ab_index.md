## fetch
- **Implementation:** fetch
- **Summary:** Core authenticated HTTP fetch wrapper with silent token refresh on 401 and space context injection
- **Dependencies:**
  - web/src/constants/index.ab
  - web/src/store/auth.ab
  - web/src/store/space.ab
  - web/src/api/fetch/types.ab

## index
- **Implementation:** index
- **Summary:** Barrel export for the fetch API layer
- **Dependencies:**
  - web/src/api/fetch/fetch.ab
  - web/src/api/fetch/methods.ab
  - web/src/api/fetch/types.ab

## methods
- **Implementation:** methods
- **Summary:** Typed HTTP method convenience wrappers built on top of apiFetch
- **Dependencies:**
  - web/src/api/fetch/fetch.ab
  - web/src/api/fetch/types.ab

## types
- **Implementation:** types
- **Summary:** Shared TypeScript types for the fetch API layer
- **Dependencies:** _none_

---

## Subdirectories
- [__tests__/](__tests__/_ab_index.md) — Code in __tests__
