## .flake8
- **Implementation:** .flake8
- **Summary:** flake8 linter configuration for the API sub-project
- **Dependencies:** _none_

## .gitignore
- **Implementation:** .gitignore
- **Summary:** Git ignore rules for the api/ Python Flask sub-project
- **Dependencies:** _none_

## Dockerfile
- **Implementation:** Dockerfile
- **Summary:** Container image definition for the Flask API production server
- **Dependencies:** _none_

## Makefile
- **Implementation:** Makefile
- **Summary:** Developer convenience targets for installing dependencies, linting, type-checking, and running tests
- **Dependencies:** _none_

## entrypoint.sh
- **Implementation:** entrypoint.sh
- **Summary:** Container startup script — optional DB seeding then gunicorn server launch
- **Dependencies:** _none_

## main
- **Implementation:** main
- **Summary:** Development entrypoint — bootstraps and runs the Flask app locally
- **Dependencies:** _none_

## pyproject.toml
- **Implementation:** pyproject.toml
- **Summary:** Python project metadata, runtime dependencies, and tool configuration for the Flask API
- **Dependencies:** _none_

## pytest.ini
- **Implementation:** pytest.ini
- **Summary:** pytest discovery configuration for the API sub-project
- **Dependencies:** _none_

## wsgi
- **Implementation:** wsgi
- **Summary:** WSGI entry point for production servers (gunicorn)
- **Dependencies:** _none_

---

## Subdirectories
- [migrations/](migrations/_ab_index.md) — Alembic database migrations
- [src/](src/_ab_index.md) — Source code: app factory, models, services, routes
- [tests/](tests/_ab_index.md) — End-to-end and unit tests
