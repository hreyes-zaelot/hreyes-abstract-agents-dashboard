## __init__
- **Implementation:** __init__
- **Summary:** Source package marker for the Flask API src/ directory
- **Dependencies:** _none_

## app
- **Implementation:** app
- **Summary:** Application factory that assembles and configures the Flask application
- **Dependencies:**
  - api/src/core/config.ab
  - api/src/core/database.ab
  - api/src/core/errors.ab
  - api/src/api/routes.ab

---

## Subdirectories
- [api/](api/_ab_index.md) — Flask blueprints for routes: auth, GitHub, spaces, runs, specs
- [core/](core/_ab_index.md) — Core utilities: database instance, error classes
- [models/](models/_ab_index.md) — SQLAlchemy ORM models: User, Space, Spec, Run, RunSpec
- [python_flask_template.egg-info/](python_flask_template.egg-info/_ab_index.md) — Code in python_flask_template.egg-info
- [repositories/](repositories/_ab_index.md) — Data access layer: User, Space, Run repositories
- [schemas/](schemas/_ab_index.md) — Pydantic validation schemas for API requests/responses
- [services/](services/_ab_index.md) — Business logic services: Auth, GitHub, Space, Run services
