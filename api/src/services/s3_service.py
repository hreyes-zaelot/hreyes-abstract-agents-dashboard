"""Best-effort S3 upload of spec content after database save."""

from __future__ import annotations

import logging

import boto3
from flask import current_app

logger = logging.getLogger(__name__)


def upload_spec(space_id: str | None, spec_id: str, content: str) -> None:
    """Upload spec content to S3. Best-effort: failures are logged, never raised.

    Key format:
      - With space:    {space_id}/{spec_id}.spec
      - Without space: no-space/{spec_id}.spec
    """
    config = current_app.config.get("APP_CONFIG")
    s3_bucket_name: str = config.s3_bucket_name if config else ""

    if not s3_bucket_name:
        logger.warning("S3_BUCKET_NAME not configured, skipping upload spec_id=%s", spec_id)
        return

    key = f"specs/{space_id}/{spec_id}.spec" if space_id is not None else f"no-space/{spec_id}.spec"

    try:
        client = boto3.client("s3")
        client.put_object(
            Bucket=s3_bucket_name,
            Key=key,
            Body=content.encode("utf-8"),
            ContentType="text/plain",
        )
    except Exception as exc:
        logger.warning(
            "S3 upload failed spec_id=%s key=%s error=%s",
            spec_id,
            key,
            exc,
        )
