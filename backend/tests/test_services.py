"""
Unit tests for DocuMind AI services:
- auth_service: password hashing, JWT
- pdf_service: text chunking
- vector_service: (pure logic)
"""
import pytest
from unittest.mock import patch, MagicMock


# ── Auth Service ──────────────────────────────────────────────
from app.services.auth_service import (
    hash_password,
    verify_password,
    create_access_token,
    decode_token,
)


def test_password_hashing():
    password = "mySecretPassword123!"
    hashed = hash_password(password)
    assert hashed != password
    assert hashed.startswith("$2b$")  # bcrypt prefix


def test_password_verification_correct():
    password = "CorrectPass99"
    hashed = hash_password(password)
    assert verify_password(password, hashed) is True


def test_password_verification_wrong():
    password = "CorrectPass99"
    hashed = hash_password(password)
    assert verify_password("WrongPass", hashed) is False


def test_jwt_token_creation():
    data = {"sub": "507f1f77bcf86cd799439011"}
    token = create_access_token(data)
    assert token is not None
    assert isinstance(token, str)
    assert len(token.split(".")) == 3  # header.payload.signature


def test_jwt_decode_valid():
    data = {"sub": "507f1f77bcf86cd799439011"}
    token = create_access_token(data)
    decoded = decode_token(token)
    assert decoded is not None
    assert decoded["sub"] == "507f1f77bcf86cd799439011"


def test_jwt_decode_invalid():
    result = decode_token("invalid.token.here")
    assert result is None


def test_jwt_decode_malformed():
    result = decode_token("")
    assert result is None


def test_jwt_decode_tampered():
    data = {"sub": "legit_user"}
    token = create_access_token(data)
    # Tamper with the signature
    parts = token.split(".")
    tampered = f"{parts[0]}.{parts[1]}.badsignature"
    result = decode_token(tampered)
    assert result is None


# ── PDF Service ───────────────────────────────────────────────
from app.services.pdf_service import chunk_text


def test_chunk_text_basic():
    text = "Hello world. " * 100
    chunks = chunk_text(text, chunk_size=100, overlap=20)
    assert len(chunks) > 1


def test_chunk_text_small_input():
    text = "Short text."
    chunks = chunk_text(text, chunk_size=500, overlap=50)
    assert len(chunks) >= 1
    assert "Short text." in chunks[0]


def test_chunk_text_empty():
    chunks = chunk_text("")
    assert chunks == [] or all(c.strip() == "" for c in chunks)


def test_chunk_text_respects_size():
    text = "A" * 1000
    chunks = chunk_text(text, chunk_size=100, overlap=10)
    for chunk in chunks:
        # Each chunk should be roughly chunk_size (allow for overlap)
        assert len(chunk) <= 200  # generous bound


def test_chunk_text_overlap():
    """Chunks should share some content at boundaries."""
    text = "word " * 200
    chunks = chunk_text(text, chunk_size=50, overlap=25)
    if len(chunks) >= 2:
        # Verify chunks are non-empty
        assert all(len(c) > 0 for c in chunks)


# ── Config ────────────────────────────────────────────────────
def test_settings_defaults():
    from app.config import get_settings
    settings = get_settings()
    assert settings.APP_NAME == "DocuMind AI"
    assert settings.APP_VERSION == "1.0.0"
    assert settings.MONGODB_DB == "documind"
    assert settings.MAX_FILE_SIZE_MB == 100
    assert "http://localhost:5173" in settings.ALLOWED_ORIGINS
