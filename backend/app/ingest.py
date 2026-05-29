"""
Document ingestion pipeline:
  1. Load PDFs from data/pdfs/
  2. Extract text with PyMuPDF
  3. Chunk with RecursiveCharacterTextSplitter
  4. Embed with sentence-transformers
  5. Store in ChromaDB
"""

import os
import sys
import fitz  # PyMuPDF
from pathlib import Path
from tqdm import tqdm
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.config import Settings as ChromaSettings

# Allow running as script
sys.path.append(str(Path(__file__).parent.parent))
from app.config import settings


PDF_DIR = Path(__file__).parent.parent / "data" / "pdfs"


def extract_text_from_pdf(pdf_path: Path) -> list[dict]:
    """Extract text page-by-page from a PDF."""
    doc = fitz.open(str(pdf_path))
    pages = []
    for page_num, page in enumerate(doc):
        text = page.get_text("text").strip()
        if text:
            pages.append({
                "text": text,
                "page_number": page_num + 1,
                "source": pdf_path.name,
            })
    doc.close()
    return pages


def chunk_pages(pages: list[dict], chunk_size: int = 500, chunk_overlap: int = 50) -> list[dict]:
    """Split page texts into smaller chunks."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = []
    for page in pages:
        splits = splitter.split_text(page["text"])
        for idx, split in enumerate(splits):
            chunks.append({
                "text": split,
                "source": page["source"],
                "page_number": page["page_number"],
                "chunk_index": idx,
            })
    return chunks


def get_chroma_collection():
    """Return (or create) the ChromaDB collection."""
    client = chromadb.PersistentClient(
        path=settings.chroma_db_path,
        settings=ChromaSettings(anonymized_telemetry=False),
    )
    collection = client.get_or_create_collection(
        name=settings.collection_name,
        metadata={"hnsw:space": "cosine"},
    )
    return client, collection


def ingest_documents():
    """Full ingestion pipeline."""
    pdf_files = list(PDF_DIR.glob("*.pdf"))
    if not pdf_files:
        print(f"❌  No PDFs found in {PDF_DIR}")
        print("    Place your 10 SWS AI PDFs in backend/data/pdfs/ and re-run.")
        sys.exit(1)

    print(f"📄  Found {len(pdf_files)} PDF(s): {[f.name for f in pdf_files]}")

    # Load embedding model
    print(f"\n🔧  Loading embedding model: {settings.embedding_model}")
    model = SentenceTransformer(settings.embedding_model)

    # Get ChromaDB collection
    client, collection = get_chroma_collection()
    print(f"🗄️   ChromaDB collection '{settings.collection_name}' ready at {settings.chroma_db_path}")

    all_chunks: list[dict] = []

    for pdf_path in tqdm(pdf_files, desc="Parsing PDFs"):
        pages = extract_text_from_pdf(pdf_path)
        chunks = chunk_pages(pages)
        all_chunks.extend(chunks)

    print(f"\n✂️   Total chunks generated: {len(all_chunks)}")

    # Batch embed + upsert
    batch_size = 64
    existing_ids = set(collection.get(include=[])["ids"])

    new_chunks = [
        c for i, c in enumerate(all_chunks)
        if f"{c['source']}_p{c['page_number']}_c{c['chunk_index']}" not in existing_ids
    ]

    if not new_chunks:
        print("✅  All chunks already ingested. Nothing to do.")
        return

    print(f"➕  Embedding {len(new_chunks)} new chunks …")

    for start in tqdm(range(0, len(new_chunks), batch_size), desc="Embedding & storing"):
        batch = new_chunks[start : start + batch_size]
        texts = [c["text"] for c in batch]
        ids = [
            f"{c['source']}_p{c['page_number']}_c{c['chunk_index']}"
            for c in batch
        ]
        metadatas = [
            {
                "source": c["source"],
                "page_number": c["page_number"],
                "chunk_index": c["chunk_index"],
            }
            for c in batch
        ]
        embeddings = model.encode(texts, show_progress_bar=False).tolist()
        collection.upsert(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )

    print(f"\n🎉  Ingestion complete! {len(new_chunks)} chunks stored in ChromaDB.")


if __name__ == "__main__":
    ingest_documents()
