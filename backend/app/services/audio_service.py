import os
from openai import AsyncOpenAI
from app.config import get_settings
from app.services.pdf_service import chunk_text

settings = get_settings()


async def transcribe_audio(file_path: str) -> dict:
    """Transcribe audio/video using OpenAI Whisper with timestamps."""
    client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

    with open(file_path, "rb") as audio_file:
        response = await client.audio.transcriptions.create(
            model="whisper-1",
            file=audio_file,
            response_format="verbose_json",
            timestamp_granularities=["segment"],
        )

    segments = []
    full_text = ""

    if hasattr(response, "segments") and response.segments:
        for seg in response.segments:
            timestamp = format_timestamp(seg.get("start", 0))
            segments.append({
                "start": seg.get("start", 0),
                "end": seg.get("end", 0),
                "text": seg.get("text", ""),
                "timestamp": timestamp,
            })
            full_text += f"[{timestamp}] {seg.get('text', '')}\n"
    else:
        full_text = getattr(response, "text", "")

    duration = 0
    if segments:
        duration = segments[-1].get("end", 0)

    return {
        "full_text": full_text,
        "segments": segments,
        "duration": duration,
        "chunks": chunk_text(full_text),
    }


def format_timestamp(seconds: float) -> str:
    """Convert seconds to HH:MM:SS format."""
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    return f"{h:02d}:{m:02d}:{s:02d}"
