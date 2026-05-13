from datetime import datetime
from typing import Optional
from pydantic import BaseModel
from enum import Enum


class FileType(str, Enum):
    PDF = "pdf"
    AUDIO = "audio"
    VIDEO = "video"


class FileStatus(str, Enum):
    UPLOADING = "uploading"
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"


class FileResponse(BaseModel):
    id: str
    name: str
    original_name: str
    file_type: FileType
    size: int
    status: FileStatus
    duration: Optional[float] = None   # seconds, for audio/video
    page_count: Optional[int] = None   # for PDFs
    thumbnail_url: Optional[str] = None
    created_at: datetime
    processed_at: Optional[datetime] = None

    class Config:
        from_attributes = True
