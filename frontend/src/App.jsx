import { useState, useRef, useEffect } from 'react'
import { askQuestion } from './hooks/useChat'

/* ── tiny helpers ───────────────────────────────────── */
const uid = () => Math.random().toString(36).slice(2)

const SUGGESTED = [
  "What is the leave policy?",
  "What are the company's core values?",
  "How do I apply for a travel reimbursement?",
  "What are the working hours?",
]

/* ── Source badge ───────────────────────────────────── */
function SourceBadge({ source, page }) {
  const label = source.length > 28 ? source.slice(0, 26) + '…' : source
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      background: '#eff6ff', border: '1px solid #bfdbfe',
      color: '#1d4ed8', borderRadius: 99, fontSize: 11,
      fontWeight: 600, padding: '2px 10px', whiteSpace: 'nowrap',
    }}>
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/>
      </svg>
      {label} · p{page}
    </span>
  )
}

/* ── Typing indicator ───────────────────────────────── */
function TypingIndicator() {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:6, padding:'12px 16px' }}>
      {[0,1,2].map(i => (
        <span key={i} style={{
          width:8, height:8, borderRadius:'50%',
          background:'#93c5fd',
          animation:'bounce 1.2s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
        }}/>
      ))}
      <style>{`@keyframes bounce{0%,80%,100%{transform:translateY(0)}40%{transform:translateY(-6px)}}`}</style>
    </div>
  )
}

/* ── Message bubble ─────────────────────────────────── */
function MessageBubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div style={{
      display:'flex', flexDirection: isUser ? 'row-reverse' : 'row',
      gap:10, alignItems:'flex-start', marginBottom:16,
      animation:'fadeUp .25s ease both',
    }}>
      {/* Avatar */}
      <div style={{
        width:36, height:36, borderRadius:10, flexShrink:0,
        background: isUser
          ? 'linear-gradient(135deg,#2563eb,#1d4ed8)'
          : 'linear-gradient(135deg,#f0f9ff,#dbeafe)',
        border: isUser ? 'none' : '1px solid #bfdbfe',
        display:'flex', alignItems:'center', justifyContent:'center',
        fontSize:15, fontWeight:700,
        color: isUser ? '#fff' : '#2563eb',
      }}>
        {isUser ? 'U' : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
          </svg>
        )}
      </div>

      {/* Bubble */}
      <div style={{ maxWidth:'72%', display:'flex', flexDirection:'column', gap:8 }}>
        <div style={{
          background: isUser
            ? 'linear-gradient(135deg,#2563eb,#1d4ed8)'
            : '#ffffff',
          color: isUser ? '#fff' : '#1e293b',
          border: isUser ? 'none' : '1px solid #e2e8f0',
          borderRadius: isUser ? '18px 4px 18px 18px' : '4px 18px 18px 18px',
          padding:'12px 16px',
          fontSize:14, lineHeight:1.65,
          boxShadow: isUser ? '0 2px 12px rgba(37,99,235,.25)' : '0 2px 8px rgba(0,0,0,.06)',
          whiteSpace:'pre-wrap',
        }}>
          {msg.content}
        </div>

        {/* Sources */}
        {msg.sources && msg.sources.length > 0 && (
          <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
            <span style={{ fontSize:11, color:'#94a3b8', fontWeight:600, marginRight:2, alignSelf:'center' }}>
              SOURCES
            </span>
            {msg.sources.map((s, i) => (
              <SourceBadge key={i} source={s.source} page={s.page_number}/>
            ))}
          </div>
        )}

        {/* Error */}
        {msg.error && (
          <div style={{
            background:'#fef2f2', border:'1px solid #fecaca',
            color:'#dc2626', borderRadius:8, padding:'8px 12px', fontSize:13,
          }}>
            {msg.content}
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Main App ────────────────────────────────────────── */
export default function App() {
  const [messages, setMessages] = useState([
    {
      id: uid(), role: 'assistant',
      content: "👋 Hello! I'm the SWS AI Document Assistant. Ask me anything about company policies, procedures, or guidelines — I'll find the answer from our official documents.",
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(question) {
    const q = (question || input).trim()
    if (!q || loading) return
    setInput('')

    const userMsg = { id: uid(), role: 'user', content: q }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const data = await askQuestion(q)
      setMessages(prev => [...prev, {
        id: uid(), role: 'assistant',
        content: data.answer,
        sources: data.sources,
      }])
    } catch (err) {
      setMessages(prev => [...prev, {
        id: uid(), role: 'assistant',
        content: err.message || 'Something went wrong. Please try again.',
        error: true,
      }])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const showSuggested = messages.length === 1

  return (
    <div style={{
      minHeight:'100vh', display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'flex-start',
      padding:'0 0 24px',
      fontFamily:"'Livvic', sans-serif",
    }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        textarea:focus{outline:none}
        textarea{resize:none; font-family:'Livvic',sans-serif;}
      `}</style>

      {/* ── Header ── */}
      <header style={{
        width:'100%', background:'#fff',
        borderBottom:'1px solid #e2e8f0',
        padding:'14px 24px',
        display:'flex', alignItems:'center', gap:14,
        boxShadow:'0 2px 12px rgba(0,0,0,.06)',
        position:'sticky', top:0, zIndex:10,
      }}>
        {/* Logo mark */}
        <div style={{
          width:40, height:40, borderRadius:10,
          background:'linear-gradient(135deg,#2563eb,#1d4ed8)',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 4px 12px rgba(37,99,235,.35)',
        }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
          </svg>
        </div>

        <div>
          <h1 style={{ fontSize:18, fontWeight:700, color:'#0d2c6e', letterSpacing:'-0.3px' }}>
            SWS AI Document Assistant
          </h1>
          <p style={{ fontSize:12, color:'#64748b', fontWeight:500 }}>
            Powered by RAG · Answers from company documents
          </p>
        </div>

        {/* Status pill */}
        <div style={{
          marginLeft:'auto', display:'flex', alignItems:'center', gap:6,
          background:'#f0fdf4', border:'1px solid #bbf7d0',
          borderRadius:99, padding:'4px 12px',
          fontSize:12, fontWeight:600, color:'#16a34a',
        }}>
          <span style={{ width:7, height:7, borderRadius:'50%', background:'#22c55e', display:'inline-block' }}/>
          Online
        </div>
      </header>

      {/* ── Chat area ── */}
      <div style={{
        flex:1, width:'100%', maxWidth:780,
        padding:'24px 16px 0',
        display:'flex', flexDirection:'column',
      }}>

        {/* Messages */}
        <div style={{ flex:1, paddingBottom:8 }}>
          {messages.map(msg => <MessageBubble key={msg.id} msg={msg}/>)}
          {loading && (
            <div style={{
              display:'flex', gap:10, alignItems:'flex-start', marginBottom:16,
            }}>
              <div style={{
                width:36, height:36, borderRadius:10, flexShrink:0,
                background:'linear-gradient(135deg,#f0f9ff,#dbeafe)',
                border:'1px solid #bfdbfe',
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'#2563eb',
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
                </svg>
              </div>
              <div style={{
                background:'#fff', border:'1px solid #e2e8f0',
                borderRadius:'4px 18px 18px 18px',
                boxShadow:'0 2px 8px rgba(0,0,0,.06)',
              }}>
                <TypingIndicator/>
              </div>
            </div>
          )}
          <div ref={bottomRef}/>
        </div>

        {/* Suggested questions */}
        {showSuggested && !loading && (
          <div style={{ marginBottom:20 }}>
            <p style={{ fontSize:12, fontWeight:600, color:'#94a3b8', marginBottom:8, letterSpacing:'.05em' }}>
              SUGGESTED QUESTIONS
            </p>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {SUGGESTED.map((q, i) => (
                <button key={i} onClick={() => send(q)} style={{
                  background:'#fff', border:'1px solid #bfdbfe',
                  color:'#2563eb', borderRadius:99, padding:'7px 14px',
                  fontSize:13, fontWeight:500, cursor:'pointer',
                  transition:'all .15s',
                  boxShadow:'0 1px 4px rgba(37,99,235,.08)',
                }}
                onMouseEnter={e => {
                  e.target.style.background='#eff6ff'
                  e.target.style.borderColor='#93c5fd'
                }}
                onMouseLeave={e => {
                  e.target.style.background='#fff'
                  e.target.style.borderColor='#bfdbfe'
                }}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Input bar ── */}
        <div style={{
          background:'#fff', border:'1.5px solid #e2e8f0',
          borderRadius:16, padding:'12px 14px',
          display:'flex', alignItems:'flex-end', gap:10,
          boxShadow:'0 4px 20px rgba(0,0,0,.08)',
          transition:'border-color .2s',
        }}
        onFocus={() => {}} // handled below
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={e => {
              setInput(e.target.value)
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px'
            }}
            onKeyDown={handleKey}
            placeholder="Ask about company policies, benefits, procedures…"
            disabled={loading}
            style={{
              flex:1, border:'none', background:'transparent',
              fontSize:14, lineHeight:1.6,
              color:'#1e293b', overflowY:'auto',
              maxHeight:120,
            }}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || loading}
            style={{
              width:40, height:40, borderRadius:10, border:'none',
              background: input.trim() && !loading
                ? 'linear-gradient(135deg,#2563eb,#1d4ed8)'
                : '#e2e8f0',
              color: input.trim() && !loading ? '#fff' : '#94a3b8',
              cursor: input.trim() && !loading ? 'pointer' : 'default',
              display:'flex', alignItems:'center', justifyContent:'center',
              flexShrink:0,
              transition:'all .15s',
              boxShadow: input.trim() && !loading ? '0 3px 10px rgba(37,99,235,.3)' : 'none',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>

        <p style={{
          textAlign:'center', fontSize:11, color:'#cbd5e1',
          marginTop:10, fontWeight:500,
        }}>
          Answers are grounded in SWS AI company documents only
        </p>
      </div>
    </div>
  )
}
