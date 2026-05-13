import os
import uuid
import aiofiles
from pathlib import Path
from datetime import datetime
from fastapi import APIRouter, HTTPException, UploadFile, File, Depends, BackgroundTasks
from bson import ObjectId
from app.database import get_db
from app.routers.auth import get_current_user
from app.models.file import FileResponse, FileType, FileStatus
from app.services.pdf_service import extract_text_from_pdf, chunk_text
from app.services.audio_service import transcribe_audio
from app.services.vector_service import build_vector_index
from app.config import get_settings

settings = get_settings()
router = APIRouter(prefix="/files", tags=["Files"])

ALLOWED_TYPES = {
    "application/pdf": FileType.PDF,
    "audio/mpeg": FileType.AUDIO,
    "audio/wav": FileType.AUDIO,
    "audio/mp3": FileType.AUDIO,
    "video/mp4": FileType.VIDEO,
    "video/webm": FileType.VIDEO,
    "video/quicktime": FileType.VIDEO,
}

MAX_SIZE = settings.MAX_FILE_SIZE_MB * 1024 * 1024


async def process_file_background(file_id: str, file_path: str, file_type: FileType):
    """Background task to extract text, transcribe, and build vector index."""
    db = get_db()
    try:
        await db.files.update_one(
            {"_id": ObjectId(file_id)},
            {"$set": {"status": FileStatus.PROCESSING}},
        )

        chunks = []
        metadata_list = []
        extra_data = {}

        if file_type == FileType.PDF:
            result = await extract_text_from_pdf(file_path)
            chunks = chunk_text(result["full_text"])
            metadata_list = [{"page": i + 1, "source": "pdf"} for i in range(len(chunks))]
            extra_data = {
                "page_count": result["page_count"],
                "full_text": result["full_text"],
                "pages": result["pages"],
            }

        elif file_type in [FileType.AUDIO, FileType.VIDEO]:
            result = await transcribe_audio(file_path)
            chunks = result["chunks"]
            segments = result["segments"]
            metadata_list = []
            for i, chunk in enumerate(chunks):
                metadata_list.append({"source": "transcript", "segment_index": i})
            extra_data = {
                "duration": result["duration"],
                "full_text": result["full_text"],
                "segments": segments,
            }

        # Build FAISS index
        if chunks:
            await build_vector_index(file_id, chunks, metadata_list)

        # Save transcript/text to DB
        await db.transcripts.update_one(
            {"file_id": file_id},
            {"$set": {
                "file_id": file_id,
                "content": extra_data.get("full_text", ""),
                "segments": extra_data.get("segments", []),
                "pages": extra_data.get("pages", []),
                "chunk_count": len(chunks),
            }},
            upsert=True,
        )

        await db.files.update_one(
            {"_id": ObjectId(file_id)},
            {"$set": {
                "status": FileStatus.READY,
                "processed_at": datetime.utcnow(),
                **{k: v for k, v in extra_data.items() if k not in ["full_text", "segments", "pages"]},
            }},
        )
        print(f"✅ File {file_id} processed successfully")

    except Exception as e:
        print(f"❌ Error processing file {file_id}: {e}")
        await db.files.update_one(
            {"_id": ObjectId(file_id)},
            {"$set": {"status": FileStatus.FAILED, "error": str(e)}},
        )


@router.post("/upload", status_code=201)
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()

    # Validate type
    content_type = file.content_type or ""
    # Try to detect by extension if content-type is generic
    ext = Path(file.filename or "").suffix.lower()
    ext_map = {
        ".pdf": "application/pdf",
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".mov": "video/quicktime",
    }
    if content_type not in ALLOWED_TYPES and ext in ext_map:
        content_type = ext_map[ext]

    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {content_type}")

    file_type = ALLOWED_TYPES[content_type]
    file_id = str(uuid.uuid4())

    # Create upload directory
    upload_path = Path(settings.UPLOAD_DIR) / file_id
    upload_path.mkdir(parents=True, exist_ok=True)
    file_path = upload_path / (file.filename or f"file{ext}")

    # Stream file to disk, check size
    size = 0
    async with aiofiles.open(str(file_path), "wb") as f:
        while chunk := await file.read(1024 * 1024):  # 1MB chunks
            size += len(chunk)
            if size > MAX_SIZE:
                await f.close()
                file_path.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail=f"File too large (max {settings.MAX_FILE_SIZE_MB}MB)")
            await f.write(chunk)

    # Insert file record
    file_doc = {
        "_id": ObjectId(file_id) if len(file_id) == 24 else ObjectId(),
        "file_id": file_id,
        "user_id": str(current_user["_id"]),
        "name": file.filename,
        "original_name": file.filename,
        "file_type": file_type.value,
        "size": size,
        "status": FileStatus.UPLOADING.value,
        "file_path": str(file_path),
        "created_at": datetime.utcnow(),
    }
    result = await db.files.insert_one(file_doc)
    doc_id = str(result.inserted_id)

    # Start background processing
    background_tasks.add_task(process_file_background, doc_id, str(file_path), file_type)

    return {
        "id": doc_id,
        "name": file.filename,
        "file_type": file_type.value,
        "size": size,
        "status": "uploading",
        "message": "File uploaded. Processing started.",
    }


@router.get("/", response_model=list)
async def list_files(current_user: dict = Depends(get_current_user)):
    db = get_db()
    files = await db.files.find(
        {"user_id": str(current_user["_id"])},
        {"file_path": 0},
    ).sort("created_at", -1).to_list(100)

    return [
        {
            "id": str(f["_id"]),
            "name": f.get("name", ""),
            "original_name": f.get("original_name", ""),
            "file_type": f.get("file_type", ""),
            "size": f.get("size", 0),
            "status": f.get("status", ""),
            "duration": f.get("duration"),
            "page_count": f.get("page_count"),
            "created_at": f.get("created_at", "").isoformat() if f.get("created_at") else None,
            "processed_at": f.get("processed_at", "").isoformat() if f.get("processed_at") else None,
        }
        for f in files
    ]


@router.get("/{file_id}/status")
async def get_file_status(file_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        f = await db.files.find_one({"_id": ObjectId(file_id), "user_id": str(current_user["_id"])})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID")
    if not f:
        raise HTTPException(status_code=404, detail="File not found")
    return {"id": file_id, "status": f.get("status", ""), "error": f.get("error")}


@router.get("/{file_id}/transcript")
async def get_transcript(file_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    transcript = await db.transcripts.find_one({"file_id": file_id})
    if not transcript:
        raise HTTPException(status_code=404, detail="Transcript not found")
    return {
        "file_id": file_id,
        "content": transcript.get("content", ""),
        "segments": transcript.get("segments", []),
        "pages": transcript.get("pages", []),
        "chunk_count": transcript.get("chunk_count", 0),
    }


@router.delete("/{file_id}", status_code=204)
async def delete_file(file_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        result = await db.files.delete_one({"_id": ObjectId(file_id), "user_id": str(current_user["_id"])})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID")
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="File not found")
    await db.transcripts.delete_one({"file_id": file_id})
