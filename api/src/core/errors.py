"""Custom domain exception classes for structured API error handling."""

from __future__ import annotations


class DomainError(Exception):
    """Base domain exception with structured error information."""

    def __init__(
        self,
        message: str,
        code: str = "DOMAIN_ERROR",
        details: dict | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.details = details


class ResourceNotFoundError(DomainError):
    """Raised when a requested resource does not exist. Maps to HTTP 404."""

    def __init__(
        self,
        message: str = "Resource not found",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="RESOURCE_NOT_FOUND", details=details)


class DuplicateResourceError(DomainError):
    """Raised when a resource already exists. Maps to HTTP 409."""

    def __init__(
        self,
        message: str = "Resource already exists",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="DUPLICATE_RESOURCE", details=details)


class ValidationDomainError(DomainError):
    """Raised when input validation fails. Maps to HTTP 422."""

    def __init__(
        self,
        message: str = "Validation error",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="VALIDATION_ERROR", details=details)


class BadRequestError(DomainError):
    """Raised when a request violates a business rule. Maps to HTTP 400."""

    def __init__(
        self,
        message: str = "Bad request",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="BAD_REQUEST", details=details)


class AuthenticationError(DomainError):
    """Raised when authentication fails. Maps to HTTP 401."""

    def __init__(
        self,
        message: str = "Authentication failed",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="AUTHENTICATION_ERROR", details=details)


class ForbiddenError(DomainError):
    """Raised when a user lacks permission to access a resource. Maps to HTTP 403."""

    def __init__(
        self,
        message: str = "Access forbidden",
        details: dict | None = None,
    ) -> None:
        super().__init__(message=message, code="FORBIDDEN", details=details)
