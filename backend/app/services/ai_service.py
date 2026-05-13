import json
from typing import AsyncGenerator
from openai import AsyncOpenAI
from app.config import get_settings
from app.services.vector_service import semantic_search

settings = get_settings()


SYSTEM_PROMPT = """You are DocuMind AI, an intelligent assistant that answers questions strictly based on the provided document/media content.

Rules:
1. Answer ONLY from the provided context chunks
2. If the answer is not in the context, say "I couldn't find information about that in the uploaded content"
3. When referencing timestamps, format them as [HH:MM:SS]
4. Be concise, clear, and helpful
5. Use markdown formatting for better readability
6. Cite the relevant section/timestamp when possible
"""


async def stream_rag_response(
    file_id: str,
    question: str,
    conversation_history: list[dict],
) -> AsyncGenerator[str, None]:
    """Stream a RAG response for a question about uploaded content."""
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    # Retrieve relevant chunks
    results = await semantic_search(file_id, question, top_k=6)
    context = "\n\n---\n\n".join([r["chunk"] for r in results]) if results else "No relevant content found."

    # Build messages
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    # Add conversation history (last 6 messages)
    for msg in conversation_history[-6:]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    # Add current question with context
    messages.append({
        "role": "user",
        "content": f"""Context from the document/media:
{context}

Question: {question}

Please answer based on the context above."""
    })

    # Stream response
    stream = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=messages,
        stream=True,
        max_tokens=1500,
        temperature=0.3,
    )

    async for chunk in stream:
        delta = chunk.choices[0].delta
        if delta.content:
            yield delta.content

    # Yield sources as metadata
    if results:
        sources = [{"chunk": r["chunk"][:200], "score": r["score"]} for r in results[:3]]
        yield f"\n\n[SOURCES]{json.dumps(sources)}[/SOURCES]"


async def generate_summary(content: str, file_type: str) -> dict:
    """Generate a comprehensive AI summary of the content."""
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    prompt = f"""Analyze this {file_type} content and provide a comprehensive summary.

Content:
{content[:8000]}

Return a JSON object with:
{{
  "short_summary": "2-3 sentence overview",
  "detailed_summary": "detailed paragraph summary",
  "key_insights": ["insight1", "insight2", ...],
  "bullet_points": ["point1", "point2", ...],
  "topics": ["topic1", "topic2", ...]
}}"""

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": "You are an expert document analyst. Always respond with valid JSON."},
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
    )

    return json.loads(response.choices[0].message.content)


async def extract_timestamps(transcript: str) -> list[dict]:
    """Extract topic timestamps from a transcript."""
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    prompt = f"""From this transcript with timestamps, identify the main topics discussed and when they start.

Transcript:
{transcript[:6000]}

Return a JSON array:
[
  {{
    "topic": "Topic name",
    "timestamp": "HH:MM:SS",
    "seconds": 0,
    "description": "Brief description of what's discussed"
  }}
]"""

    response = await client.chat.completions.create(
        model=settings.OPENAI_MODEL,
        messages=[
            {"role": "system", "content": "You are an expert at analyzing transcripts. Always respond with valid JSON array."},
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
        temperature=0.2,
    )

    result = json.loads(response.choices[0].message.content)
    # Handle both {"timestamps": [...]} and direct array
    if isinstance(result, dict):
        return result.get("timestamps", result.get("topics", []))
    return result
