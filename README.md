# SWS AI RAG Chatbot

A Retrieval-Augmented Generation (RAG) chatbot that answers questions from SWS AI company documents using semantic search and an LLM.

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` | Free, fast, runs locally, 384-dim vectors |
| Vector DB | ChromaDB (local persistent) | Zero infra, easy setup, cosine similarity |
| LLM | Groq (`llama3-8b-8192`) | Fast inference, free tier, good instruction following |
| Backend | FastAPI + Python | Async, auto-docs at `/docs` |
| Frontend | React + Vite | Fast HMR, lightweight |

## Project Structure

```
sws-rag-chatbot/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI app + /api/chat endpoint
│   │   ├── ingest.py      # PDF ingestion pipeline (run once)
│   │   ├── retriever.py   # ChromaDB query
│   │   ├── llm.py         # Groq API call
│   │   └── config.py      # Settings from .env
│   ├── data/pdfs/         # ← Place your 10 PDFs here
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # Chat UI
│   │   └── hooks/useChat.js
│   ├── index.html
│   └── package.json
├── autopush.sh            # Auto git push every 15 min
└── README.md
```

---

## Setup Instructions

### 1. Clone & initialise

```bash
git clone <your-repo-url>
cd sws-rag-chatbot
```

### 2. Backend setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy env file and fill in your Groq API key
cp .env.example .env
# Edit .env → set GROQ_API_KEY=your_key_here
```

### 3. Add PDFs

Copy your 10 SWS AI PDF documents into:
```
backend/data/pdfs/
```

### 4. Run the ingestion pipeline (one-time)

```bash
cd backend
source venv/bin/activate
python -m app.ingest
```

You should see output like:
```
📄  Found 10 PDF(s): [...]
🔧  Loading embedding model ...
✂️   Total chunks generated: 847
✅  Ingestion complete! 847 chunks stored in ChromaDB.
```

### 5. Start the backend

```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

API will be live at: http://localhost:8000  
Swagger docs: http://localhost:8000/docs

### 6. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Chat UI will be live at: http://localhost:5173

---

## Git Auto-Push (every 15 minutes)

In a separate terminal, from the project root:

```bash
bash autopush.sh
```

This will automatically `git add -A`, commit with a timestamp, and `git push origin main` every 15 minutes.

---

## API Reference

### `POST /api/chat`

**Request:**
```json
{ "question": "What is the leave policy?" }
```

**Response:**
```json
{
  "answer": "Employees are entitled to 18 days of annual leave...",
  "sources": [
    { "source": "Hr Policy", "page_number": 4 },
    { "source": "Leave Policy", "page_number": 2 }
  ],
  "chunks_used": 5
}
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `GROQ_API_KEY` | required | Your Groq API key |
| `GROQ_MODEL` | `llama3-8b-8192` | Groq model to use |
| `EMBEDDING_MODEL` | `sentence-transformers/all-MiniLM-L6-v2` | HuggingFace model |
| `CHROMA_DB_PATH` | `./chroma_db` | Where ChromaDB persists |
| `TOP_K_CHUNKS` | `5` | Number of chunks to retrieve |
