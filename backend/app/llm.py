"""
LLM module — calls Groq with retrieved context.
The model is instructed to answer ONLY from the provided context.
"""

from groq import Groq
from app.config import settings

_client = Groq(api_key=settings.groq_api_key)

SYSTEM_PROMPT = """You are a helpful company assistant for SWS AI. 
You answer employee and stakeholder questions strictly based on the company documents provided as context.

Rules:
- Answer ONLY from the provided context. Do not use outside knowledge.
- If the answer is not in the context, respond exactly: "I don't have that information in the company documents."
- Be concise, professional, and friendly.
- Do not make up facts, names, dates, or policies.
- If relevant, mention which document the information comes from."""


def build_context(chunks: list[dict]) -> str:
    """Format retrieved chunks into a context block for the prompt."""
    parts = []
    for i, chunk in enumerate(chunks, 1):
        source = chunk["source"].replace(".pdf", "").replace("_", " ").title()
        parts.append(
            f"[Source {i}: {source} — Page {chunk['page_number']}]\n{chunk['text']}"
        )
    return "\n\n---\n\n".join(parts)


def generate_answer(question: str, chunks: list[dict]) -> str:
    """Send question + context to Groq and return the answer."""
    if not chunks:
        return "I don't have that information in the company documents."

    context = build_context(chunks)

    user_message = f"""Context from company documents:

{context}

---

Question: {question}

Answer based only on the context above:"""

    response = _client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message},
        ],
        temperature=0.2,
        max_tokens=1024,
    )

    return response.choices[0].message.content.strip()
