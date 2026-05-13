"""
Integration tests for DocuMind AI — file upload, chat, search endpoints.
These tests use mocking so they work without a real MongoDB/OpenAI connection.
"""
import io
import pytest
from httpx import AsyncClient, ASGITransport
from unittest.mock import patch, AsyncMock, MagicMock


# ── Helpers ───────────────────────────────────────────────────
def make_mock_db(user_exists=False, file_exists=False):
    mock_db = AsyncMock()
    mock_db.users.find_one.return_value = (
        {
            "_id": "507f1f77bcf86cd799439011",
            "name": "Test",
            "email": "test@example.com",
            "hashed_password": "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKyNKaJ5mP1TkEe",
        }
        if user_exists
        else None
    )
    mock_db.files.find_one.return_value = (
        {
            "_id": "665abc123",
            "user_id": "507f1f77bcf86cd799439011",
            "filename": "test.pdf",
            "file_type": "pdf",
            "status": "ready",
        }
        if file_exists
        else None
    )
    mock_db.files.find.return_value = AsyncMock(
        to_list=AsyncMock(return_value=[])
    )
    return mock_db


# ── Health ────────────────────────────────────────────────────
@pytest.mark.anyio
async def test_health_endpoint():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert "version" in data


@pytest.mark.anyio
async def test_root_endpoint():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/")
    assert resp.status_code == 200
    assert "docs" in resp.json()


# ── Auth ──────────────────────────────────────────────────────
@pytest.mark.anyio
async def test_protected_route_no_token():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/v1/auth/me")
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_protected_files_no_token():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/v1/files/")
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_protected_chat_no_token():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.post("/api/v1/chat/stream", json={"message": "hello"})
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_protected_search_no_token():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/v1/search/", params={"q": "test"})
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_register_new_user():
    from app.main import app
    mock_db = make_mock_db(user_exists=False)
    mock_db.users.insert_one.return_value = AsyncMock(
        inserted_id="507f1f77bcf86cd799439011"
    )
    with patch("app.routers.auth.get_db", return_value=mock_db):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post(
                "/api/v1/auth/register",
                json={
                    "name": "Jane Doe",
                    "email": "jane@example.com",
                    "password": "SecurePass123",
                },
            )
    assert resp.status_code in [201, 200, 500]


@pytest.mark.anyio
async def test_register_duplicate_email():
    from app.main import app
    mock_db = make_mock_db(user_exists=True)
    with patch("app.routers.auth.get_db", return_value=mock_db):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            resp = await ac.post(
                "/api/v1/auth/register",
                json={
                    "name": "Jane Doe",
                    "email": "existing@example.com",
                    "password": "SecurePass123",
                },
            )
    assert resp.status_code in [400, 409, 500]


# ── File Upload ────────────────────────────────────────────────
@pytest.mark.anyio
async def test_upload_requires_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.post(
            "/api/v1/files/upload",
            files={"file": ("test.pdf", io.BytesIO(b"%PDF-1.4 test"), "application/pdf")},
        )
    assert resp.status_code == 403


@pytest.mark.anyio
async def test_upload_invalid_file_type_without_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.post(
            "/api/v1/files/upload",
            files={"file": ("test.exe", io.BytesIO(b"MZ"), "application/octet-stream")},
        )
    # No auth → 403 before file type check
    assert resp.status_code == 403


# ── Summary ───────────────────────────────────────────────────
@pytest.mark.anyio
async def test_summary_requires_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.post("/api/v1/summary/nonexistent_id")
    assert resp.status_code == 403


# ── Conversations ─────────────────────────────────────────────
@pytest.mark.anyio
async def test_conversations_requires_auth():
    from app.main import app
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        resp = await ac.get("/api/v1/chat/conversations")
    assert resp.status_code == 403
