const API_BASE = import.meta.env.VITE_API_URL || ''

/**
 * Send a question to the RAG backend.
 * @param {string} question
 * @returns {Promise<{answer: string, sources: Array, chunks_used: number}>}
 */
export async function askQuestion(question) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `Request failed (${res.status})`)
  }

  return res.json()
}
