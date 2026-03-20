"""Basic API tests for template validation."""

from __future__ import annotations

from flask.testing import FlaskClient


def test_health(client: FlaskClient) -> None:
    """Health endpoint returns expected payload."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_home(client: FlaskClient) -> None:
    """Home endpoint returns expected payload."""
    response = client.get("/")
    assert response.status_code == 200
    assert response.get_json() == {"message": "python-flask-template"}
