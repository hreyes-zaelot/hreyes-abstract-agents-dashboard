"""Unit tests for s3_service.upload_spec."""

from __future__ import annotations

import logging
from unittest.mock import MagicMock, patch

import pytest

from src.core.config import AppConfig
from src.services import s3_service


@pytest.fixture
def app_ctx(app):
    """App context with s3_bucket_name configured."""
    app.config["APP_CONFIG"] = AppConfig(testing=True, s3_bucket_name="my-bucket")
    with app.app_context():
        yield app


@pytest.fixture
def app_ctx_no_bucket(app):
    """App context with empty s3_bucket_name."""
    app.config["APP_CONFIG"] = AppConfig(testing=True, s3_bucket_name="")
    with app.app_context():
        yield app


def test_successful_upload_calls_put_object(app_ctx) -> None:
    """Successful upload calls boto3 put_object with correct parameters."""
    mock_s3_client = MagicMock()
    with patch("src.services.s3_service.boto3") as mock_boto3:
        mock_boto3.client.return_value = mock_s3_client
        s3_service.upload_spec(space_id="space-123", spec_id="spec-456", content="spec content")

    mock_boto3.client.assert_called_once_with("s3")
    mock_s3_client.put_object.assert_called_once_with(
        Bucket="my-bucket",
        Key="space-123/spec-456.spec",
        Body=b"spec content",
        ContentType="text/plain",
    )


def test_empty_bucket_name_skips_upload(app_ctx_no_bucket, caplog) -> None:
    """upload_spec skips upload and logs a warning when s3_bucket_name is empty."""
    with patch("src.services.s3_service.boto3") as mock_boto3:
        with caplog.at_level(logging.WARNING, logger="src.services.s3_service"):
            s3_service.upload_spec(
                space_id="space-123", spec_id="spec-456", content="content"
            )
        mock_boto3.client.assert_not_called()
    assert "S3_BUCKET_NAME not configured" in caplog.text


def test_boto3_client_error_caught_and_logged(app_ctx, caplog) -> None:
    """ClientError from boto3 is caught and logged as warning; no exception propagates."""
    from botocore.exceptions import ClientError

    mock_s3_client = MagicMock()
    error_response = {"Error": {"Code": "NoSuchBucket", "Message": "No bucket"}}
    mock_s3_client.put_object.side_effect = ClientError(error_response, "PutObject")

    with patch("src.services.s3_service.boto3") as mock_boto3:
        mock_boto3.client.return_value = mock_s3_client
        with caplog.at_level(logging.WARNING, logger="src.services.s3_service"):
            s3_service.upload_spec(
                space_id="space-123", spec_id="spec-456", content="content"
            )

    assert "spec-456" in caplog.text
    assert "space-123/spec-456.spec" in caplog.text


def test_generic_exception_caught_and_logged(app_ctx, caplog) -> None:
    """Generic exception from boto3 is caught and logged as warning; no exception propagates."""
    mock_s3_client = MagicMock()
    mock_s3_client.put_object.side_effect = Exception("network error")

    with patch("src.services.s3_service.boto3") as mock_boto3:
        mock_boto3.client.return_value = mock_s3_client
        with caplog.at_level(logging.WARNING, logger="src.services.s3_service"):
            s3_service.upload_spec(
                space_id="space-123", spec_id="spec-456", content="content"
            )

    assert caplog.records


def test_none_space_id_uses_no_space_prefix(app_ctx) -> None:
    """upload_spec uses 'no-space' prefix when space_id is None."""
    mock_s3_client = MagicMock()
    with patch("src.services.s3_service.boto3") as mock_boto3:
        mock_boto3.client.return_value = mock_s3_client
        s3_service.upload_spec(space_id=None, spec_id="spec-789", content="content")

    mock_s3_client.put_object.assert_called_once_with(
        Bucket="my-bucket",
        Key="no-space/spec-789.spec",
        Body=b"content",
        ContentType="text/plain",
    )


def test_space_id_provided_uses_space_id_prefix(app_ctx) -> None:
    """upload_spec uses space_id as the S3 key prefix when provided."""
    mock_s3_client = MagicMock()
    with patch("src.services.s3_service.boto3") as mock_boto3:
        mock_boto3.client.return_value = mock_s3_client
        s3_service.upload_spec(space_id="ws-001", spec_id="spec-abc", content="content")

    mock_s3_client.put_object.assert_called_once_with(
        Bucket="my-bucket",
        Key="ws-001/spec-abc.spec",
        Body=b"content",
        ContentType="text/plain",
    )
