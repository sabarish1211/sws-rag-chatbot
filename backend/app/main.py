from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List

from app.retriever import retrieve_chunks
from app.llm import generate_answer
from app.config import settings

app = FastAPI(
    title="SWS AI RAG Chatbot API",
    description="Answers questions from SWS AI company documents using RAG.",
    version="1.0.0",
)

# Allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / Response models ──────────────────────────────────────────────────

class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)


class SourceDocument(BaseModel):
    source: str
    page_number: int


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceDocument]
    chunks_used: int


# ── Endpoints ──────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "ok", "message": "SWS AI RAG Chatbot API is running 🚀"}


@app.get("/health")
def health():
    return {"status": "healthy", "model": settings.groq_model}


@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    """
    RAG pipeline:
      1. Embed the question
      2. Retrieve top-K relevant chunks from ChromaDB
      3. Generate a grounded answer with Groq
      4. Return answer + source documents
    """
    question = request.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    # Step 1 & 2: Retrieve relevant chunks
    chunks = retrieve_chunks(question, top_k=settings.top_k_chunks)

    # Step 3: Generate answer
    answer = generate_answer(question, chunks)

    # Step 4: Deduplicate sources
    seen = set()
    sources: list[SourceDocument] = []
    for chunk in chunks:
        key = (chunk["source"], chunk["page_number"])
        if key not in seen:
            seen.add(key)
            # Clean up source name for display
            display_name = (
                chunk["source"]
                .replace(".pdf", "")
                .replace("_", " ")
                .replace("-", " ")
                .title()
            )
            sources.append(SourceDocument(source=display_name, page_number=chunk["page_number"]))

    return ChatResponse(
        answer=answer,
        sources=sources,
        chunks_used=len(chunks),
    )
