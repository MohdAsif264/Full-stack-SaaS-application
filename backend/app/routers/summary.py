from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
from bson import ObjectId
from app.database import get_db
from app.routers.auth import get_current_user
from app.services.ai_service import generate_summary, extract_timestamps

router = APIRouter(prefix="/summary", tags=["Summary"])


@router.post("/{file_id}")
async def create_summary(file_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    user_id = str(current_user["_id"])

    # Get file
    try:
        file_doc = await db.files.find_one({"_id": ObjectId(file_id), "user_id": user_id})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID")
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")
    if file_doc.get("status") != "ready":
        raise HTTPException(status_code=400, detail="File is still processing")

    # Check for existing summary
    existing = await db.summaries.find_one({"file_id": file_id})
    if existing:
        return _format_summary(existing)

    # Get transcript/text
    transcript = await db.transcripts.find_one({"file_id": file_id})
    if not transcript:
        raise HTTPException(status_code=404, detail="Content not found")

    content = transcript.get("content", "")
    file_type = file_doc.get("file_type", "document")

    # Generate summary
    summary_data = await generate_summary(content, file_type)

    # Extract timestamps for audio/video
    timestamps = []
    if file_type in ["audio", "video"] and content:
        timestamps = await extract_timestamps(content)

    # Save to DB
    now = datetime.utcnow()
    doc = {
        "file_id": file_id,
        "user_id": user_id,
        "short_summary": summary_data.get("short_summary", ""),
        "detailed_summary": summary_data.get("detailed_summary", ""),
        "key_insights": summary_data.get("key_insights", []),
        "bullet_points": summary_data.get("bullet_points", []),
        "topics": summary_data.get("topics", []),
        "timestamps": timestamps,
        "created_at": now,
    }
    result = await db.summaries.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _format_summary(doc)


@router.get("/{file_id}")
async def get_summary(file_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    summary = await db.summaries.find_one({"file_id": file_id})
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not generated yet")
    return _format_summary(summary)


def _format_summary(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "file_id": doc.get("file_id", ""),
        "short_summary": doc.get("short_summary", ""),
        "detailed_summary": doc.get("detailed_summary", ""),
        "key_insights": doc.get("key_insights", []),
        "bullet_points": doc.get("bullet_points", []),
        "topics": doc.get("topics", []),
        "timestamps": doc.get("timestamps", []),
        "created_at": doc.get("created_at", "").isoformat() if doc.get("created_at") else None,
    }
