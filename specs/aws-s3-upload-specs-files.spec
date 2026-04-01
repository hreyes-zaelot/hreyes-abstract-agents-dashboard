---
id: aws-s3-upload-specs-files
sort: 22
---

# Spec: Upload Spec Files to S3 After Database Save

## Purpose

After a Spec is successfully saved to the database (on create or update), its content must also be persisted to an AWS S3 bucket.

The database save flow is unchanged. The S3 upload is a best-effort secondary operation that runs after the database transaction commits. A failure in the S3 upload must never fail or roll back the database operation.

## Environment Variable

A new environment variable `S3_BUCKET_NAME` must be read by the backend to determine the target S3 bucket.

- If `S3_BUCKET_NAME` is not set or is empty, the upload is skipped and a warning is logged.
- `S3_BUCKET_NAME` must be added to `AppConfig` in `src/core/config.py`.

## Dependency

Add `boto3` to the backend Python dependencies in `api/pyproject.toml`.

## S3 Key Format

The S3 object key for each uploaded spec file must follow this pattern:

```
specs/{space_id}/{spec_id}.spec
```

The full S3 URI will be:

```
s3://{S3_BUCKET_NAME}/specs/{space_id}/{spec_id}.spec
```

If the Spec has no `space_id` (i.e. it is `None`), use the literal string `no-space` as the prefix:

```
specs/no-space/{spec_id}.spec
```

## New Service: s3_service.py

Create a new file `src/services/s3_service.py` containing a single public function:

```python
def upload_spec(space_id: str | None, spec_id: str, content: str) -> None
```

### Behavior

- Reads `S3_BUCKET_NAME` from the environment via `AppConfig`.
- If `S3_BUCKET_NAME` is not set or empty: log a warning and return without attempting the upload.
- Build the S3 key using the format above (substituting `no-space` when `space_id` is `None`).
- Use `boto3.client("s3")` to call `put_object` with:
  - `Bucket`: the value of `S3_BUCKET_NAME`
  - `Key`: the constructed key
  - `Body`: `content.encode("utf-8")`
  - `ContentType`: `"text/plain"`
- If `boto3` raises any exception: log the error at `WARNING` level and return — do NOT re-raise.
- AWS credentials are resolved via the standard boto3 credential chain (environment variables `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_SESSION_TOKEN`, or the attached IAM role).

## Hook in spec_service.py

After `spec_repository.create_spec(...)` returns successfully, call:

```python
s3_service.upload_spec(space_id, spec.id, data.content)
```

After `spec_repository.update_spec(...)` returns successfully, call:

```python
s3_service.upload_spec(updated.space_id, updated.id, updated.content)
```

Both calls must be placed after the repository call completes. The S3 call is fire-and-forget: any failure is logged but does not affect the response returned to the caller.

## Acceptance Criteria

- AC1: GIVEN `S3_BUCKET_NAME` is set, WHEN a Spec is created via `POST /api/specs`, THEN the spec content is uploaded to S3 at key `{space_id}/{spec_id}.spec` inside the configured bucket.
- AC2: GIVEN `S3_BUCKET_NAME` is set, WHEN a Spec is updated via `PUT /api/specs/<spec_id>`, THEN the updated content is re-uploaded to S3 at the same key.
- AC3: GIVEN `S3_BUCKET_NAME` is not set, WHEN a Spec is created or updated, THEN the DB save succeeds and no S3 call is made.
- AC4: GIVEN the S3 upload raises an exception, WHEN a Spec is created or updated, THEN the API still returns a successful response and the DB record is persisted.
- AC5: GIVEN a Spec has no `space_id`, WHEN the upload runs, THEN the S3 key uses `no-space` as the prefix.
