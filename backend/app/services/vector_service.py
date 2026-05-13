import os
import json
import pickle
import numpy as np
from pathlib import Path
from openai import AsyncOpenAI
from app.config import get_settings

settings = get_settings()

# In-memory FAISS index store: {file_id: {"index": faiss_index, "chunks": [...], "metadata": [...]}}
_vector_store: dict = {}


async def get_embeddings(texts: list[str]) -> list[list[float]]:
    """Get OpenAI embeddings for a list of texts."""
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
    response = await client.embeddings.create(
        model=settings.OPENAI_EMBEDDING_MODEL,
        input=texts,
    )
    return [item.embedding for item in response.data]


async def build_vector_index(file_id: str, chunks: list[str], metadata: list[dict] = None):
    """Build a FAISS index from text chunks and store it."""
    try:
        import faiss
    except ImportError:
        print("FAISS not installed, skipping vector index")
        return

    if not chunks:
        return

    embeddings = await get_embeddings(chunks)
    vectors = np.array(embeddings, dtype=np.float32)

    dimension = vectors.shape[1]
    index = faiss.IndexFlatIP(dimension)  # Inner product (cosine similarity)
    faiss.normalize_L2(vectors)
    index.add(vectors)

    _vector_store[file_id] = {
        "index": index,
        "chunks": chunks,
        "metadata": metadata or [{}] * len(chunks),
    }

    # Persist to disk
    store_path = Path(settings.UPLOAD_DIR) / file_id
    store_path.mkdir(parents=True, exist_ok=True)
    with open(store_path / "vector_store.pkl", "wb") as f:
        pickle.dump({
            "chunks": chunks,
            "metadata": metadata or [{}] * len(chunks),
            "vectors": vectors,
        }, f)

    print(f"✅ Built FAISS index for {file_id} with {len(chunks)} chunks")


async def semantic_search(file_id: str, query: str, top_k: int = 5) -> list[dict]:
    """Search for relevant chunks given a query."""
    try:
        import faiss
    except ImportError:
        return []

    # Load from memory or disk
    if file_id not in _vector_store:
        store_path = Path(settings.UPLOAD_DIR) / file_id / "vector_store.pkl"
        if not store_path.exists():
            return []
        with open(store_path, "rb") as f:
            data = pickle.load(f)

        vectors = data["vectors"]
        dimension = vectors.shape[1]
        index = faiss.IndexFlatIP(dimension)
        faiss.normalize_L2(vectors)
        index.add(vectors)
        _vector_store[file_id] = {
            "index": index,
            "chunks": data["chunks"],
            "metadata": data["metadata"],
        }

    store = _vector_store[file_id]
    query_embedding = await get_embeddings([query])
    query_vector = np.array(query_embedding, dtype=np.float32)
    faiss.normalize_L2(query_vector)

    scores, indices = store["index"].search(query_vector, min(top_k, len(store["chunks"])))

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx >= 0:
            results.append({
                "chunk": store["chunks"][idx],
                "score": float(score),
                "metadata": store["metadata"][idx],
            })
    return results
