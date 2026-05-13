from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel
from enum import Enum


class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"


class ChatMessage(BaseModel):
    role: MessageRole
    content: str
    sources: Optional[List[dict]] = None
    timestamps: Optional[List[dict]] = None
    created_at: datetime = None


class ChatRequest(BaseModel):
    message: str
    file_id: Optional[str] = None
    conversation_id: Optional[str] = None


class ConversationResponse(BaseModel):
    id: str
    title: str
    file_id: Optional[str] = None
    file_name: Optional[str] = None
    messages: List[ChatMessage] = []
    created_at: datetime
    updated_at: datetime
