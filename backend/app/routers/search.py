from fastapi import APIRouter, HTTPException, Depends, Query
from app.routers.auth import get_current_user
from app.services.vector_service import semantic_search
from app.database import get_db
from bson import ObjectId

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("/")
async def search(
    q: str = Query(..., min_length=1),
    file_id: str = Query(...),
    top_k: int = Query(default=5, ge=1, le=20),
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    user_id = str(current_user["_id"])

    # Validate file belongs to user
    try:
        file_doc = await db.files.find_one({"_id": ObjectId(file_id), "user_id": user_id})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file ID")
    if not file_doc:
        raise HTTPException(status_code=404, detail="File not found")

    results = await semantic_search(file_id, q, top_k=top_k)

    return {
        "query": q,
        "file_id": file_id,
        "results": [
            {
                "text": r["chunk"],
                "score": round(r["score"], 4),
                "metadata": r.get("metadata", {}),
            }
            for r in results
        ],
    }
