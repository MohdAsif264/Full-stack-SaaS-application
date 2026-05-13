import os
import fitz  # PyMuPDF
import aiofiles
from pathlib import Path
from app.config import get_settings

settings = get_settings()


async def extract_text_from_pdf(file_path: str) -> dict:
    """Extract text and metadata from a PDF file."""
    doc = fitz.open(file_path)
    pages = []
    full_text = ""

    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text()
        pages.append({
            "page": page_num + 1,
            "text": text,
            "char_count": len(text),
        })
        full_text += f"\n\n[Page {page_num + 1}]\n{text}"

    metadata = {
        "title": doc.metadata.get("title", ""),
        "author": doc.metadata.get("author", ""),
        "page_count": len(doc),
        "full_text": full_text,
        "pages": pages,
    }
    doc.close()
    return metadata


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """Split text into overlapping chunks for RAG."""
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        if chunk.strip():
            chunks.append(chunk)
        start = end - overlap
    return chunks
