from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class TimestampItem(BaseModel):
    topic: str
    timestamp: str       # "00:24:15"
    seconds: float
    description: str


class SummaryResponse(BaseModel):
    id: str
    file_id: str
    short_summary: str
    detailed_summary: str
    key_insights: List[str]
    bullet_points: List[str]
    topics: List[str]
    timestamps: Optional[List[TimestampItem]] = None
    created_at: datetime
