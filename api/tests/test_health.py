"""Basic API tests for the health endpoint."""

from __future__ import annotations

from flask.testing import FlaskClient


def test_health_endpoint_returns_200_with_status_ok(client: FlaskClient) -> None:
    """Health endpoint returns 200 with status ok."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_home_endpoint_returns_200_with_project_name(client: FlaskClient) -> None:
    """Home endpoint returns 200 with project name."""
    response = client.get("/")
    assert response.status_code == 200
    assert response.get_json() == {"message": "python-flask-template"}
