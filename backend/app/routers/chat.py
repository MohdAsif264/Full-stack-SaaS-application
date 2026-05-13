import json
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from bson import ObjectId
from app.database import get_db
from app.routers.auth import get_current_user
from app.models.chat import ChatRequest
from app.services.ai_service import stream_rag_response

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/stream")
async def chat_stream(req: ChatRequest, current_user: dict = Depends(get_current_user)):
    """Stream a RAG chat response via Server-Sent Events."""
    db = get_db()
    user_id = str(current_user["_id"])

    # Validate file belongs to user
    file_doc = None
    if req.file_id:
        try:
            file_doc = await db.files.find_one(
                {"_id": ObjectId(req.file_id), "user_id": user_id}
            )
        except Exception:
            pass
        if not file_doc:
            raise HTTPException(status_code=404, detail="File not found")
        if file_doc.get("status") != "ready":
            raise HTTPException(status_code=400, detail="File is still processing")

    # Get or create conversation
    conv_id = req.conversation_id
    history = []
    if conv_id:
        try:
            conv = await db.conversations.find_one({"_id": ObjectId(conv_id), "user_id": user_id})
            if conv:
                history = conv.get("messages", [])
        except Exception:
            pass

    # Save user message
    user_msg = {
        "role": "user",
        "content": req.message,
        "created_at": datetime.utcnow().isoformat(),
    }
    history.append(user_msg)

    async def event_generator():
        full_response = ""
        sources = []

        try:
            file_id = req.file_id or (str(file_doc["_id"]) if file_doc else None)
            if not file_id:
                yield f"data: {json.dumps({'type': 'error', 'content': 'No file selected'})}\n\n"
                return

            async for chunk in stream_rag_response(file_id, req.message, history[:-1]):
                if chunk.startswith("\n\n[SOURCES]") and chunk.endswith("[/SOURCES]"):
                    sources_json = chunk.replace("\n\n[SOURCES]", "").replace("[/SOURCES]", "")
                    try:
                        sources = json.loads(sources_json)
                    except Exception:
                        pass
                    yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
                else:
                    full_response += chunk
                    yield f"data: {json.dumps({'type': 'chunk', 'content': chunk})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'content': str(e)})}\n\n"
            return

        # Save assistant message and update conversation
        assistant_msg = {
            "role": "assistant",
            "content": full_response,
            "sources": sources,
            "created_at": datetime.utcnow().isoformat(),
        }

        now = datetime.utcnow()
        if conv_id:
            try:
                await db.conversations.update_one(
                    {"_id": ObjectId(conv_id)},
                    {"$push": {"messages": {"$each": [user_msg, assistant_msg]}}, "$set": {"updated_at": now}},
                )
            except Exception:
                pass
        else:
            title = req.message[:60] + ("..." if len(req.message) > 60 else "")
            new_conv = {
                "user_id": user_id,
                "file_id": req.file_id,
                "file_name": file_doc.get("name", "") if file_doc else "",
                "title": title,
                "messages": [user_msg, assistant_msg],
                "created_at": now,
                "updated_at": now,
            }
            result = await db.conversations.insert_one(new_conv)
            yield f"data: {json.dumps({'type': 'conversation_id', 'id': str(result.inserted_id)})}\n\n"

        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/conversations")
async def list_conversations(current_user: dict = Depends(get_current_user)):
    db = get_db()
    conversations = await db.conversations.find(
        {"user_id": str(current_user["_id"])},
        {"messages": {"$slice": -1}},
    ).sort("updated_at", -1).to_list(50)

    return [
        {
            "id": str(c["_id"]),
            "title": c.get("title", "Chat"),
            "file_id": c.get("file_id"),
            "file_name": c.get("file_name", ""),
            "message_count": len(c.get("messages", [])),
            "updated_at": c.get("updated_at", "").isoformat() if c.get("updated_at") else None,
            "created_at": c.get("created_at", "").isoformat() if c.get("created_at") else None,
        }
        for c in conversations
    ]


@router.get("/conversations/{conv_id}")
async def get_conversation(conv_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        conv = await db.conversations.find_one(
            {"_id": ObjectId(conv_id), "user_id": str(current_user["_id"])}
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversation ID")
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {
        "id": str(conv["_id"]),
        "title": conv.get("title", "Chat"),
        "file_id": conv.get("file_id"),
        "file_name": conv.get("file_name", ""),
        "messages": conv.get("messages", []),
        "created_at": conv.get("created_at", "").isoformat() if conv.get("created_at") else None,
    }


@router.delete("/conversations/{conv_id}", status_code=204)
async def delete_conversation(conv_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    try:
        await db.conversations.delete_one(
            {"_id": ObjectId(conv_id), "user_id": str(current_user["_id"])}
        )
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid conversation ID")
