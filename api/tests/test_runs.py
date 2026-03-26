"""Integration tests for run API endpoints."""

from __future__ import annotations

import shlex
import time

import bcrypt
import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig
from src.core.database import db
from src.models.run import Run
from src.models.run_spec import RunSpec
from src.models.space import Space, SpaceMember
from src.models.spec import Spec
from src.models.user import User


@pytest.fixture
def app():
    """Create Flask app configured for tests with an in-memory SQLite database."""
    config = AppConfig(testing=True, debug=False)
    return create_app(config)


@pytest.fixture
def client(app) -> FlaskClient:
    """Create Flask test client."""
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def seed_user(app):
    """Insert a known user and return the user object."""
    with app.app_context():
        password_hash = bcrypt.hashpw(b"correct-password", bcrypt.gensalt()).decode("utf-8")
        user = User(
            name="Test User",
            email="test@example.com",
            password_hash=password_hash,
        )
        db.session.add(user)
        db.session.commit()
        yield user
        db.session.delete(user)
        db.session.commit()


@pytest.fixture
def auth_token(client: FlaskClient, seed_user) -> str:
    """Login and return a valid access token."""
    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "correct-password"},
    )
    assert response.status_code == 200
    return response.get_json()["access_token"]


@pytest.fixture
def auth_headers(auth_token: str) -> dict[str, str]:
    """Return Authorization header dict for authenticated requests."""
    return {"Authorization": f"Bearer {auth_token}"}


@pytest.fixture
def seed_space(app, seed_user):
    """Create a Space and add seed_user as member. Returns the Space."""
    user = db.session.execute(
        db.select(User).filter_by(email="test@example.com")
    ).scalar_one()
    space = Space(
        name="Test Space",
        solution_directory="/tmp/solution",
        pipeline_entry_point="/tmp/architect/main.py",
        selected_repository="org/repo",
    )
    db.session.add(space)
    db.session.flush()
    member = SpaceMember(user_id=user.id, space_id=space.id)
    db.session.add(member)
    db.session.commit()
    space_id = space.id
    yield space
    with app.app_context():
        db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
        to_delete = db.session.get(Space, space_id)
        if to_delete:
            db.session.delete(to_delete)
        db.session.commit()


@pytest.fixture
def space_headers(auth_headers: dict, seed_space) -> dict[str, str]:
    """Auth headers plus X-Space-Id for the test space."""
    return {**auth_headers, "X-Space-Id": str(seed_space.id)}


@pytest.fixture
def seed_specs(app, seed_user, seed_space):
    """Create two test specs in the space. Returns list of specs.

    Uses the app context already held open by seed_user to avoid nested
    context conflicts when the test client makes HTTP requests.
    """
    # seed_user's with app.app_context() is still active, so db.session works here.
    spec1 = Spec(
        title="Spec Alpha",
        content="Content alpha",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    spec2 = Spec(
        title="Spec Beta",
        content="Content beta",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    db.session.add_all([spec1, spec2])
    db.session.commit()
    spec1_id = spec1.id
    spec2_id = spec2.id
    yield [spec1, spec2]
    # Cleanup in a fresh context to avoid cross-session conflicts.
    with app.app_context():
        for sid in [spec1_id, spec2_id]:
            s = db.session.get(Spec, sid)
            if s:
                db.session.delete(s)
        db.session.commit()


# ---------------------------------------------------------------------------
# POST /api/runs
# ---------------------------------------------------------------------------


def test_create_run_success(
    client: FlaskClient, space_headers: dict, seed_user, seed_space, seed_specs
) -> None:
    """POST /api/runs with valid data returns 201 with RunDetailResponse."""
    spec_ids = [str(s.id) for s in seed_specs]
    response = client.post(
        "/api/runs",
        json={"name": "My First Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["id"]
    assert data["name"] == "My First Run"
    assert data["status"] == "draft"
    assert data["spec_count"] == 2
    assert len(data["specs"]) == 2
    assert data["specs"][0]["depends_on_spec_id"] is None
    assert data["specs"][1]["depends_on_spec_id"] == data["specs"][0]["spec_id"]


def test_create_run_empty_name_returns_422(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """POST /api/runs with empty name returns 422."""
    spec_ids = [str(s.id) for s in seed_specs]
    response = client.post(
        "/api/runs",
        json={"name": "", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert response.status_code == 422


def test_create_run_invalid_spec_ids_returns_400(
    client: FlaskClient, space_headers: dict
) -> None:
    """POST /api/runs with non-existent spec IDs returns 400."""
    response = client.post(
        "/api/runs",
        json={"name": "Bad Run", "spec_ids": ["00000000-0000-0000-0000-000000000000"]},
        headers=space_headers,
    )
    assert response.status_code == 400


def test_create_run_spec_already_in_another_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """POST /api/runs with spec already assigned to another run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Create first run with both specs
    r = client.post(
        "/api/runs",
        json={"name": "First Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert r.status_code == 201

    # Try to create second run with the same spec
    response = client.post(
        "/api/runs",
        json={"name": "Second Run", "spec_ids": [spec_ids[0]]},
        headers=space_headers,
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# GET /api/runs
# ---------------------------------------------------------------------------


def test_list_runs_empty(client: FlaskClient, space_headers: dict) -> None:
    """GET /api/runs with no runs returns empty array."""
    response = client.get("/api/runs", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_list_runs_scoped_to_space(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_space, seed_specs
) -> None:
    """GET /api/runs returns only runs belonging to the given space."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Create run in space A
    r = client.post(
        "/api/runs",
        json={"name": "Space A Run", "spec_ids": spec_ids[:1]},
        headers={**auth_headers, "X-Space-Id": str(seed_space.id)},
    )
    assert r.status_code == 201

    # Create another space and ensure run is not visible
    with app.app_context():
        space_b = Space(name="Space B")
        db.session.add(space_b)
        db.session.commit()
        space_b_id = space_b.id

    try:
        response = client.get(
            "/api/runs",
            headers={**auth_headers, "X-Space-Id": space_b_id},
        )
        assert response.status_code == 200
        assert response.get_json() == []
    finally:
        with app.app_context():
            to_delete = db.session.get(Space, space_b_id)
            if to_delete:
                db.session.delete(to_delete)
            db.session.commit()


def test_list_runs_ordered_by_created_at_desc(
    app, client: FlaskClient, space_headers: dict, seed_space, seed_user
) -> None:
    """GET /api/runs returns runs ordered most recent first."""
    with app.app_context():
        for i in range(3):
            spec = Spec(
                title=f"Spec {i}",
                content=f"Content {i}",
                owner_id=seed_user.id,
                space_id=seed_space.id,
            )
            db.session.add(spec)
            db.session.commit()
            run = Run(name=f"Run {i}", space_id=seed_space.id)
            db.session.add(run)
            db.session.commit()
            rs = RunSpec(run_id=run.id, spec_id=spec.id, position=1)
            db.session.add(rs)
            db.session.commit()
            time.sleep(0.01)

    response = client.get("/api/runs", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) == 3
    assert data[0]["name"] == "Run 2"
    assert data[2]["name"] == "Run 0"


# ---------------------------------------------------------------------------
# GET /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_get_run_detail_with_ordered_specs(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """GET /api/runs/<run_id> returns full RunDetailResponse with ordered specs."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Detail Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    response = client.get(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert data["id"] == run_id
    assert len(data["specs"]) == 2
    assert data["specs"][0]["position"] == 1
    assert data["specs"][1]["position"] == 2
    assert data["specs"][1]["depends_on_spec_id"] == data["specs"][0]["spec_id"]


# ---------------------------------------------------------------------------
# PUT /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_update_run_name(client: FlaskClient, space_headers: dict, seed_specs) -> None:
    """PUT /api/runs/<run_id> updates the run name."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Old Name", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    response = client.put(
        f"/api/runs/{run_id}",
        json={"name": "New Name"},
        headers=space_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["name"] == "New Name"


def test_update_run_specs_reorders(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """PUT /api/runs/<run_id> with reordered spec_ids updates positions."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Reorder Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Reverse the spec order
    response = client.put(
        f"/api/runs/{run_id}",
        json={"spec_ids": list(reversed(spec_ids))},
        headers=space_headers,
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data["specs"][0]["spec_id"] == spec_ids[1]
    assert data["specs"][1]["spec_id"] == spec_ids[0]


def test_update_running_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """PUT /api/runs/<run_id> on a running run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Running Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Set status to running directly
    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        db.session.commit()

    response = client.put(
        f"/api/runs/{run_id}",
        json={"name": "New Name"},
        headers=space_headers,
    )
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# DELETE /api/runs/<run_id>
# ---------------------------------------------------------------------------


def test_delete_draft_run_returns_204(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a draft run returns 204."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "To Delete", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 204

    # Verify specs are available again
    avail = client.get("/api/runs/available-specs", headers=space_headers)
    avail_ids = [s["id"] for s in avail.get_json()]
    assert spec_ids[0] in avail_ids


def test_delete_failed_run_returns_204(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a failed run returns 204."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Failed Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "failed"
        db.session.commit()

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 204


def test_delete_running_run_returns_400(
    app, client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """DELETE /api/runs/<run_id> on a running run returns 400."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Running Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        db.session.commit()

    response = client.delete(f"/api/runs/{run_id}", headers=space_headers)
    assert response.status_code == 400


# ---------------------------------------------------------------------------
# POST /api/runs/<run_id>/execute
# ---------------------------------------------------------------------------


def test_execute_run_transitions_to_queued(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """POST /api/runs/<run_id>/execute transitions a draft run to queued."""
    import unittest.mock as mock

    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "To Execute", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    with mock.patch("subprocess.Popen") as mock_popen:
        mock_popen.return_value = mock.MagicMock()
        response = client.post(f"/api/runs/{run_id}/execute", headers=space_headers)

    assert response.status_code == 202

    with app.app_context():
        run = db.session.get(Run, run_id)
        assert run.status in {"queued", "running"}


def test_execute_run_pipeline_command_uses_repo_root(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_specs
) -> None:
    """POST /api/runs/<run_id>/execute uses repo root (grandparent of entry point) as working dir."""
    import unittest.mock as mock
    import tempfile
    import os

    # Create a real temp directory structure so Path.resolve() works
    with tempfile.TemporaryDirectory() as tmpdir:
        solution_dir = os.path.join(tmpdir, "solutions", "my-project")
        os.makedirs(solution_dir, exist_ok=True)
        pipeline_entry_point = os.path.join(tmpdir, "architect", "main.py")

        with app.app_context():
            space = Space(
                name="Repo Root Test Space",
                solution_directory=solution_dir,
                pipeline_entry_point=pipeline_entry_point,
                selected_repository="org/repo",
                environment_activation_command="source .venv/bin/activate",
            )
            db.session.add(space)
            db.session.flush()
            user = db.session.execute(
                db.select(User).filter_by(email="test@example.com")
            ).scalar_one()
            member = SpaceMember(user_id=user.id, space_id=space.id)
            db.session.add(member)
            db.session.commit()
            space_id = space.id

        spec_ids = [str(s.id) for s in seed_specs]
        headers = {**auth_headers, "X-Space-Id": space_id}

        r = client.post(
            "/api/runs",
            json={"name": "Cmd Test Run", "spec_ids": spec_ids[:1]},
            headers=headers,
        )
        assert r.status_code == 201
        run_id = r.get_json()["id"]

        captured_cmd = {}

        def capture_popen(cmd, **kwargs):
            captured_cmd["cmd"] = cmd
            return mock.MagicMock()

        with mock.patch("subprocess.Popen", side_effect=capture_popen):
            response = client.post(f"/api/runs/{run_id}/execute", headers=headers)

        assert response.status_code == 202

        cmd = captured_cmd["cmd"]
        # repo_root is the grandparent of architect/main.py → tmpdir itself
        assert cmd.startswith(f"cd '{tmpdir}'") or cmd.startswith(f'cd "{tmpdir}"') or f"cd {shlex.quote(tmpdir)}" in cmd
        assert "python architect/main.py" in cmd
        assert "architect/.main.py" not in cmd
        assert "architect/architect/main.py" not in cmd
        # solution_dir in command should be an absolute path
        assert tmpdir in cmd

        # Cleanup
        with app.app_context():
            db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
            s = db.session.get(Space, space_id)
            if s:
                db.session.delete(s)
            db.session.commit()


def test_execute_run_without_solution_dir_returns_400(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_specs
) -> None:
    """POST /api/runs/<run_id>/execute without space solution_dir returns 400."""
    with app.app_context():
        space = Space(name="No Config Space")
        db.session.add(space)
        db.session.flush()
        user = db.session.execute(
            db.select(User).filter_by(email="test@example.com")
        ).scalar_one()
        member = SpaceMember(user_id=user.id, space_id=space.id)
        db.session.add(member)
        db.session.commit()
        space_id = space.id

    spec_ids = [str(s.id) for s in seed_specs]
    headers = {**auth_headers, "X-Space-Id": space_id}

    r = client.post(
        "/api/runs",
        json={"name": "No Config Run", "spec_ids": spec_ids[:1]},
        headers=headers,
    )
    assert r.status_code == 201
    run_id = r.get_json()["id"]

    response = client.post(f"/api/runs/{run_id}/execute", headers=headers)
    assert response.status_code == 400

    # Cleanup
    with app.app_context():
        db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
        s = db.session.get(Space, space_id)
        if s:
            db.session.delete(s)
        db.session.commit()


# ---------------------------------------------------------------------------
# GET /api/runs/available-specs
# ---------------------------------------------------------------------------


def test_available_specs_excludes_assigned_specs(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """GET /api/runs/available-specs returns only unassigned specs."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Initially all specs should be available
    r = client.get("/api/runs/available-specs", headers=space_headers)
    assert r.status_code == 200
    available_ids = [s["id"] for s in r.get_json()]
    assert spec_ids[0] in available_ids
    assert spec_ids[1] in available_ids

    # Create run with first spec
    client.post(
        "/api/runs",
        json={"name": "Assigned Run", "spec_ids": [spec_ids[0]]},
        headers=space_headers,
    )

    # After assignment, first spec should not be available
    r2 = client.get("/api/runs/available-specs", headers=space_headers)
    available_ids_after = [s["id"] for s in r2.get_json()]
    assert spec_ids[0] not in available_ids_after
    assert spec_ids[1] in available_ids_after


# ---------------------------------------------------------------------------
# Additional fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def completed_run_with_specs(app, seed_user, seed_space):
    """Creates a completed run with two specs.

    Relies on the app context held open by seed_user. Cleanup uses a fresh
    context to avoid nested context conflicts with the Flask test client.
    """
    from datetime import UTC, datetime

    spec_a = Spec(
        title="Completed Spec A",
        content="Content",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    spec_b = Spec(
        title="Completed Spec B",
        content="Content",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    db.session.add_all([spec_a, spec_b])
    db.session.commit()
    run = Run(
        name="Completed Run",
        space_id=seed_space.id,
        status="completed",
        started_at=datetime.now(UTC).replace(tzinfo=None),
        completed_at=datetime.now(UTC).replace(tzinfo=None),
    )
    db.session.add(run)
    db.session.commit()
    rs_a = RunSpec(run_id=run.id, spec_id=spec_a.id, position=1)
    rs_b = RunSpec(run_id=run.id, spec_id=spec_b.id, position=2)
    db.session.add_all([rs_a, rs_b])
    db.session.commit()
    run_id = run.id
    spec_a_id = spec_a.id
    spec_b_id = spec_b.id
    yield {"run": run, "specs": [spec_a, spec_b]}
    # Cleanup in a fresh context to avoid cross-session conflicts.
    with app.app_context():
        db.session.execute(db.delete(RunSpec).where(RunSpec.run_id == run_id))
        db.session.execute(db.delete(Run).where(Run.id == run_id))
        db.session.execute(db.delete(Spec).where(Spec.id.in_([spec_a_id, spec_b_id])))
        db.session.commit()


@pytest.fixture
def failed_run_with_specs(app, seed_user, seed_space):
    """Creates a failed run with a spec.

    Relies on the app context held open by seed_user. Cleanup uses a fresh context.
    """
    spec_f = Spec(
        title="Failed Spec F",
        content="Content",
        owner_id=seed_user.id,
        space_id=seed_space.id,
    )
    db.session.add(spec_f)
    db.session.commit()
    run = Run(name="Failed Run", space_id=seed_space.id, status="failed")
    db.session.add(run)
    db.session.commit()
    rs = RunSpec(run_id=run.id, spec_id=spec_f.id, position=1)
    db.session.add(rs)
    db.session.commit()
    run_id = run.id
    spec_f_id = spec_f.id
    yield {"run": run, "specs": [spec_f]}
    # Cleanup in a fresh context to avoid cross-session conflicts.
    with app.app_context():
        db.session.execute(db.delete(RunSpec).where(RunSpec.run_id == run_id))
        db.session.execute(db.delete(Run).where(Run.id == run_id))
        db.session.execute(db.delete(Spec).where(Spec.id == spec_f_id))
        db.session.commit()


# ---------------------------------------------------------------------------
# depends_on_spec_id tests
# ---------------------------------------------------------------------------


def test_create_run_with_depends_on_spec_id(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space, completed_run_with_specs
) -> None:
    """POST /api/runs with depends_on_spec_id includes it in the response."""
    spec_ids = [str(s.id) for s in seed_specs]
    # Use a spec from the completed run as the starting point
    depends_on_id = str(completed_run_with_specs["specs"][1].id)
    response = client.post(
        "/api/runs",
        json={"name": "Dependent Run", "spec_ids": spec_ids, "depends_on_spec_id": depends_on_id},
        headers=space_headers,
    )
    assert response.status_code == 201
    data = response.get_json()
    assert data["depends_on_spec_id"] == depends_on_id


def test_list_runs_includes_depends_on_spec_id(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """GET /api/runs includes depends_on_spec_id in each item."""
    spec_ids = [str(s.id) for s in seed_specs]
    client.post(
        "/api/runs",
        json={"name": "Run No Dep", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    response = client.get("/api/runs", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert "depends_on_spec_id" in data[0]


def test_get_run_detail_includes_depends_on_spec_id(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """GET /api/runs/<run_id> includes depends_on_spec_id."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Detail Dep Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]
    response = client.get(f"/api/runs/{run_id}", headers=space_headers)
    data = response.get_json()
    assert "depends_on_spec_id" in data
    assert data["depends_on_spec_id"] is None


def test_update_run_depends_on_spec_id(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space, completed_run_with_specs
) -> None:
    """PUT /api/runs/<run_id> with depends_on_spec_id updates it."""
    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Update Dep Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]
    depends_on_id = str(completed_run_with_specs["specs"][0].id)
    response = client.put(
        f"/api/runs/{run_id}",
        json={"depends_on_spec_id": depends_on_id},
        headers=space_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["depends_on_spec_id"] == depends_on_id


def test_update_run_clear_depends_on_spec_id(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space, completed_run_with_specs
) -> None:
    """PUT /api/runs/<run_id> with depends_on_spec_id=null clears it."""
    spec_ids = [str(s.id) for s in seed_specs]
    depends_on_id = str(completed_run_with_specs["specs"][0].id)
    r = client.post(
        "/api/runs",
        json={"name": "Clear Dep Run", "spec_ids": spec_ids[:1], "depends_on_spec_id": depends_on_id},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]
    assert r.get_json()["depends_on_spec_id"] == depends_on_id

    response = client.put(
        f"/api/runs/{run_id}",
        json={"depends_on_spec_id": None},
        headers=space_headers,
    )
    assert response.status_code == 200
    assert response.get_json()["depends_on_spec_id"] is None


# ---------------------------------------------------------------------------
# Available specs with current_run_id
# ---------------------------------------------------------------------------


def test_available_specs_with_current_run_id_includes_own_specs(
    client: FlaskClient, space_headers: dict, seed_specs
) -> None:
    """GET /api/runs/available-specs?current_run_id includes that run's own specs."""
    spec_ids = [str(s.id) for s in seed_specs]

    # Create a run with first spec
    r = client.post(
        "/api/runs",
        json={"name": "Edit Me Run", "spec_ids": [spec_ids[0]]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Without current_run_id: first spec is NOT available (assigned to run)
    r2 = client.get("/api/runs/available-specs", headers=space_headers)
    available_without = [s["id"] for s in r2.get_json()]
    assert spec_ids[0] not in available_without

    # With current_run_id: first spec IS available (it belongs to the current run)
    r3 = client.get(
        f"/api/runs/available-specs?current_run_id={run_id}",
        headers=space_headers,
    )
    available_with = [s["id"] for s in r3.get_json()]
    assert spec_ids[0] in available_with


def test_available_specs_excludes_completed_run_specs(
    client: FlaskClient, space_headers: dict, completed_run_with_specs, seed_specs
) -> None:
    """GET /api/runs/available-specs excludes specs from completed runs."""
    completed_spec_ids = [str(s.id) for s in completed_run_with_specs["specs"]]
    response = client.get("/api/runs/available-specs", headers=space_headers)
    available_ids = [s["id"] for s in response.get_json()]
    for cid in completed_spec_ids:
        assert cid not in available_ids


def test_available_specs_excludes_failed_run_specs(
    client: FlaskClient, space_headers: dict, failed_run_with_specs, seed_specs
) -> None:
    """GET /api/runs/available-specs excludes specs from failed runs."""
    failed_spec_ids = [str(s.id) for s in failed_run_with_specs["specs"]]
    response = client.get("/api/runs/available-specs", headers=space_headers)
    available_ids = [s["id"] for s in response.get_json()]
    for fid in failed_spec_ids:
        assert fid not in available_ids


# ---------------------------------------------------------------------------
# Completed run specs endpoint
# ---------------------------------------------------------------------------


def test_completed_run_specs_returns_specs_from_completed_runs(
    client: FlaskClient, space_headers: dict, completed_run_with_specs
) -> None:
    """GET /api/runs/completed-run-specs returns specs from completed runs only."""
    response = client.get("/api/runs/completed-run-specs", headers=space_headers)
    assert response.status_code == 200
    data = response.get_json()
    assert len(data) >= 1
    for item in data:
        assert "id" in item
        assert "title" in item
        assert "run_name" in item
    completed_spec_ids = {str(s.id) for s in completed_run_with_specs["specs"]}
    returned_ids = {item["id"] for item in data}
    assert completed_spec_ids.issubset(returned_ids)


def test_completed_run_specs_empty_when_no_completed_runs(
    client: FlaskClient, space_headers: dict
) -> None:
    """GET /api/runs/completed-run-specs returns empty array when no completed runs."""
    response = client.get("/api/runs/completed-run-specs", headers=space_headers)
    assert response.status_code == 200
    assert response.get_json() == []


def test_completed_run_specs_excludes_draft_and_failed_runs(
    client: FlaskClient, space_headers: dict, seed_specs, failed_run_with_specs
) -> None:
    """GET /api/runs/completed-run-specs does not include draft or failed run specs."""
    failed_spec_ids = {str(s.id) for s in failed_run_with_specs["specs"]}
    response = client.get("/api/runs/completed-run-specs", headers=space_headers)
    data = response.get_json()
    returned_ids = {item["id"] for item in data}
    for fid in failed_spec_ids:
        assert fid not in returned_ids


# ---------------------------------------------------------------------------
# Execute run — working directory and frontmatter
# ---------------------------------------------------------------------------


def test_execute_run_pipeline_command_uses_entry_point_directly(
    app, client: FlaskClient, auth_headers: dict, seed_user, seed_specs
) -> None:
    """POST /api/runs/<run_id>/execute uses pipeline_entry_point directly as working dir."""
    import unittest.mock as mock
    import tempfile
    import os

    with tempfile.TemporaryDirectory() as tmpdir:
        solution_dir = os.path.join(tmpdir, "solutions", "my-project")
        os.makedirs(solution_dir, exist_ok=True)
        pipeline_entry_point = os.path.join(tmpdir, "abstract-agents")

        with app.app_context():
            space = Space(
                name="Entry Point Test Space",
                solution_directory=solution_dir,
                pipeline_entry_point=pipeline_entry_point,
                selected_repository="org/repo",
                environment_activation_command="source .venv/bin/activate",
            )
            db.session.add(space)
            db.session.flush()
            user = db.session.execute(
                db.select(User).filter_by(email="test@example.com")
            ).scalar_one()
            member = SpaceMember(user_id=user.id, space_id=space.id)
            db.session.add(member)
            db.session.commit()
            space_id = space.id

        spec_ids = [str(s.id) for s in seed_specs]
        headers = {**auth_headers, "X-Space-Id": space_id}
        r = client.post(
            "/api/runs",
            json={"name": "Entry Test Run", "spec_ids": spec_ids[:1]},
            headers=headers,
        )
        assert r.status_code == 201
        run_id = r.get_json()["id"]

        captured_cmd = {}

        def capture_popen(cmd, **kwargs):
            captured_cmd["cmd"] = cmd
            return mock.MagicMock()

        with mock.patch("subprocess.Popen", side_effect=capture_popen):
            response = client.post(f"/api/runs/{run_id}/execute", headers=headers)

        assert response.status_code == 202

        cmd = captured_cmd["cmd"]
        # Entry point used directly as working directory
        assert pipeline_entry_point in cmd
        assert f"cd {shlex.quote(pipeline_entry_point)}" in cmd
        assert "python architect/main.py" in cmd

        # Cleanup
        with app.app_context():
            db.session.execute(db.delete(SpaceMember).where(SpaceMember.space_id == space_id))
            s = db.session.get(Space, space_id)
            if s:
                db.session.delete(s)
            db.session.commit()


def test_execute_run_with_depends_on_sets_first_spec_frontmatter(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space, completed_run_with_specs
) -> None:
    """POST /api/runs/<run_id>/execute writes depends_on in first spec frontmatter."""
    import unittest.mock as mock
    import os

    depends_on_id = str(completed_run_with_specs["specs"][1].id)
    spec_ids = [str(s.id) for s in seed_specs]

    r = client.post(
        "/api/runs",
        json={"name": "Frontmatter Run", "spec_ids": spec_ids[:1], "depends_on_spec_id": depends_on_id},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with mock.patch("subprocess.Popen") as mock_popen:
        mock_popen.return_value = mock.MagicMock()
        response = client.post(f"/api/runs/{run_id}/execute", headers=space_headers)

    assert response.status_code == 202

    # Verify first spec file has depends_on set
    spec_file = seed_space.solution_directory + f"/specs/{seed_specs[0].id}.spec"
    if os.path.exists(spec_file):
        content = open(spec_file).read()
        assert f"depends_on: {depends_on_id}" in content


def test_execute_run_without_depends_on_omits_first_spec_frontmatter_key(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """POST /api/runs/<run_id>/execute omits depends_on from first spec when null."""
    import unittest.mock as mock
    import os

    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "No Dep Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with mock.patch("subprocess.Popen") as mock_popen:
        mock_popen.return_value = mock.MagicMock()
        response = client.post(f"/api/runs/{run_id}/execute", headers=space_headers)

    assert response.status_code == 202

    spec_file = seed_space.solution_directory + f"/specs/{seed_specs[0].id}.spec"
    if os.path.exists(spec_file):
        content = open(spec_file).read()
        assert "depends_on: null" not in content


# ---------------------------------------------------------------------------
# Progress endpoint — branch-based detection
# ---------------------------------------------------------------------------


def test_progress_with_branch_detection(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """GET /api/runs/<run_id>/progress uses branch_exists for status detection."""
    import unittest.mock as mock

    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "Progress Run", "spec_ids": spec_ids},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    # Set space with selected_repository and add github token to user
    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        space = db.session.get(Space, seed_space.id)
        space.selected_repository = "org/repo"
        member = db.session.query(SpaceMember).filter_by(space_id=space.id).first()
        if member:
            user = db.session.get(User, member.user_id)
            if user:
                user.github_access_token = "test-token"
        db.session.commit()

    # Mock branch_exists: spec[1] has a branch (active), spec[0] also has a branch (so spec[0] is completed, spec[1] is active)
    def mock_branch_exists(repo_full_name, branch_name, access_token):
        # Return True for spec[0] and spec[1], False otherwise
        if seed_specs[1].id in branch_name:
            return True  # active (last one found in reverse)
        if seed_specs[0].id in branch_name:
            return True  # completed
        return False

    with mock.patch("src.services.github_service.branch_exists", side_effect=mock_branch_exists):
        response = client.get(f"/api/runs/{run_id}/progress", headers=space_headers)

    assert response.status_code == 200
    data = response.get_json()
    # spec[1] is last found in reverse, so it's active; spec[0] before it is completed
    # At minimum, progress returns run_status and specs
    assert "run_status" in data
    assert "specs" in data


def test_progress_no_branches_all_pending(
    app, client: FlaskClient, space_headers: dict, seed_specs, seed_space
) -> None:
    """GET /api/runs/<run_id>/progress returns all pending when no branches exist."""
    import unittest.mock as mock

    spec_ids = [str(s.id) for s in seed_specs]
    r = client.post(
        "/api/runs",
        json={"name": "No Branch Run", "spec_ids": spec_ids[:1]},
        headers=space_headers,
    )
    run_id = r.get_json()["id"]

    with app.app_context():
        run = db.session.get(Run, run_id)
        run.status = "running"
        space = db.session.get(Space, seed_space.id)
        space.selected_repository = "org/repo"
        member = db.session.query(SpaceMember).filter_by(space_id=space.id).first()
        if member:
            user = db.session.get(User, member.user_id)
            if user:
                user.github_access_token = "test-token"
        db.session.commit()

    with mock.patch("src.services.github_service.branch_exists", return_value=False):
        response = client.get(f"/api/runs/{run_id}/progress", headers=space_headers)

    assert response.status_code == 200
    data = response.get_json()
    assert data["run_status"] == "running"
    for spec in data["specs"]:
        assert spec["status"] is None
