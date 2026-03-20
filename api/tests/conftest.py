"""Pytest fixtures for Flask template tests."""

from __future__ import annotations

from collections.abc import Generator

import pytest
from flask.testing import FlaskClient

from src.app import create_app
from src.core.config import AppConfig


@pytest.fixture
def app():
    """Create Flask app configured for tests."""
    config = AppConfig(testing=True, debug=False)
    return create_app(config)


@pytest.fixture
def client(app) -> Generator[FlaskClient, None, None]:
    """Create test client."""
    with app.test_client() as test_client:
        yield test_client
