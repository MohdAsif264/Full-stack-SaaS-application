# DocuMind AI — API Documentation

Base URL: `http://localhost:8000/api/v1`

All protected endpoints require the `Authorization: Bearer <JWT>` header.

---

## Authentication

### `POST /auth/register`
Register a new user.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response `201`:**
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": "665abc...",
    "name": "John Doe",
    "email": "john@example.com",
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

---

### `POST /auth/login`
Login and receive a JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response `200`:** Same as register.

---

### `GET /auth/me` 🔒
Get current authenticated user.

**Response `200`:**
```json
{
  "id": "665abc...",
  "name": "John Doe",
  "email": "john@example.com",
  "created_at": "2024-01-01T00:00:00Z"
}
```

---

## Files

### `POST /files/upload` 🔒
Upload a PDF, audio, or video file. Processing (embedding, transcription) happens in the background.

**Content-Type:** `multipart/form-data`

**Form Fields:**
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | ✅ | PDF, MP3, WAV, MP4, WebM |

**Response `200`:**
```json
{
  "file_id": "665abc...",
  "filename": "meeting.mp4",
  "file_type": "video",
  "status": "processing",
  "message": "File uploaded. Processing started in background."
}
```

---

### `GET /files/` 🔒
List all files uploaded by the current user.

**Response `200`:**
```json
[
  {
    "_id": "665abc...",
    "filename": "meeting.mp4",
    "file_type": "video",
    "file_size": 52428800,
    "status": "ready",
    "chunk_count": 142,
    "created_at": "2024-01-01T00:00:00Z"
  }
]
```

---

### `GET /files/{file_id}/status` 🔒
Poll the processing status of an uploaded file.

**Status values:** `uploading` | `processing` | `ready` | `error`

**Response `200`:**
```json
{
  "file_id": "665abc...",
  "status": "ready",
  "chunk_count": 142
}
```

---

### `GET /files/{file_id}/transcript` 🔒
Retrieve the full transcript for an audio/video file.

**Response `200`:**
```json
{
  "file_id": "665abc...",
  "transcript": "Welcome to our quarterly review...",
  "segments": [
    {
      "start": 0.0,
      "end": 5.2,
      "text": "Welcome to our quarterly review."
    }
  ]
}
```

---

### `DELETE /files/{file_id}` 🔒
Delete a file and all associated data (transcript, embeddings, summaries).

**Response `200`:**
```json
{ "message": "File deleted successfully" }
```

---

## Chat (SSE Streaming)

### `POST /chat/stream` 🔒
Send a question and receive a **Server-Sent Events (SSE)** streaming response.

**Request Body:**
```json
{
  "message": "What was discussed in the authentication section?",
  "file_id": "665abc...",
  "conversation_id": null
}
```

**SSE Event Types:**

| Event `type` | Fields | Description |
|---|---|---|
| `content` | `content: string` | Streamed answer token |
| `sources` | `sources: [{content, filename, score}]` | RAG source chunks |
| `conversation_id` | `conversation_id: string` | ID for this conversation |
| `done` | — | Stream complete |
| `error` | `content: string` | Error message |

**Example stream:**
```
data: {"type": "content", "content": "The "}
data: {"type": "content", "content": "authentication "}
data: {"type": "sources", "sources": [...]}
data: {"type": "conversation_id", "conversation_id": "abc123"}
data: {"type": "done"}
```

---

### `GET /chat/conversations` 🔒
List all conversations for the current user.

**Response `200`:**
```json
[
  {
    "_id": "abc123",
    "file_id": "665abc...",
    "title": "Meeting Q&A",
    "message_count": 12,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T01:00:00Z"
  }
]
```

---

### `GET /chat/conversations/{conversation_id}` 🔒
Get full conversation with all messages.

**Response `200`:**
```json
{
  "_id": "abc123",
  "messages": [
    { "role": "user", "content": "What was discussed?", "timestamp": "..." },
    { "role": "assistant", "content": "The meeting covered...", "timestamp": "..." }
  ]
}
```

---

### `DELETE /chat/conversations/{conversation_id}` 🔒
Delete a conversation.

---

## AI Summary

### `POST /summary/{file_id}` 🔒
Generate (or regenerate) an AI summary for a file.

**Response `200`:**
```json
{
  "file_id": "665abc...",
  "short_summary": "A quarterly review covering Q3 results...",
  "detailed_summary": "The meeting opened with...",
  "key_insights": ["Revenue up 23%", "New product launches in Q4"],
  "bullet_points": ["Discussed authentication", "Reviewed deployment"],
  "topics": ["Finance", "Product", "Engineering"],
  "timestamps": [
    {
      "topic": "Authentication Discussion",
      "timestamp": "00:24:15",
      "seconds": 1455.0,
      "description": "Team reviewed JWT and session management"
    }
  ]
}
```

---

### `GET /summary/{file_id}` 🔒
Get cached summary for a file (avoid re-generating).

---

## Semantic Search

### `GET /search/` 🔒
Search across all uploaded files using vector similarity.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `q` | string | ✅ | Search query |
| `file_id` | string | ❌ | Restrict to a specific file |
| `file_type` | string | ❌ | Filter by `pdf`, `audio`, `video` |
| `top_k` | int | ❌ | Number of results (default: 5, max: 20) |

**Response `200`:**
```json
{
  "query": "authentication security",
  "results": [
    {
      "file_id": "665abc...",
      "filename": "meeting.mp4",
      "file_type": "video",
      "content": "We use JWT tokens with a 7-day expiry...",
      "score": 0.92,
      "timestamp": "00:24:15",
      "chunk_index": 14
    }
  ]
}
```

---

## Health

### `GET /health`
Returns server health status (no auth required).

```json
{
  "status": "healthy",
  "version": "1.0.0",
  "app": "DocuMind AI"
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "detail": "Error message here"
}
```

| Status | Meaning |
|--------|---------|
| `400` | Bad request / Validation error |
| `401` | Unauthorized — invalid or missing JWT |
| `403` | Forbidden — insufficient permissions |
| `404` | Resource not found |
| `413` | File too large (exceeds MAX_FILE_SIZE_MB) |
| `422` | Unprocessable entity |
| `500` | Internal server error |

---

## Interactive API Docs

When the backend is running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`
