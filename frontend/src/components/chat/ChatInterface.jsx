import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import {
  Brain, User, Send, Paperclip, Square, ChevronDown,
  Copy, Check, Sparkles, MessageSquare, FileText
} from 'lucide-react'
import { chatAPI } from '../../api/client'
import { formatRelativeTime, truncate } from '../../lib/utils'

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3">
      <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
        <Brain className="w-4 h-4 text-brand-400" />
      </div>
      <div className="chat-bubble-ai flex items-center gap-1.5 py-4">
        <div className="typing-dot" />
        <div className="typing-dot" />
        <div className="typing-dot" />
      </div>
    </div>
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={copy} className="btn-icon opacity-50 hover:opacity-100 absolute top-2 right-2">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  )
}

function MessageBubble({ message }) {
  const isAI = message.role === 'assistant'

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isAI ? '' : 'flex-row-reverse'}`}
    >
      {/* Avatar */}
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${
        isAI
          ? 'bg-brand-500/20 border border-brand-500/30'
          : 'bg-white/10 border border-white/20'
      }`}>
        {isAI
          ? <Brain className="w-4 h-4 text-brand-400" />
          : <User className="w-4 h-4 text-slate-300" />
        }
      </div>

      {/* Content */}
      <div className={`flex flex-col gap-1 max-w-[85%] ${isAI ? '' : 'items-end'}`}>
        <div className={isAI ? 'chat-bubble-ai' : 'chat-bubble-user'}>
          {isAI ? (
            <div className="prose-ai">
              <ReactMarkdown
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '')
                    return !inline && match ? (
                      <div className="relative">
                        <CopyButton text={String(children)} />
                        <SyntaxHighlighter
                          style={oneDark}
                          language={match[1]}
                          PreTag="div"
                          className="!rounded-xl !bg-black/40 !border !border-white/10 !text-xs"
                          {...props}
                        >
                          {String(children).replace(/\n$/, '')}
                        </SyntaxHighlighter>
                      </div>
                    ) : (
                      <code className="px-1.5 py-0.5 rounded bg-white/10 text-brand-300 font-mono text-xs" {...props}>
                        {children}
                      </code>
                    )
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm">{message.content}</p>
          )}
        </div>

        {/* Sources */}
        {isAI && message.sources?.length > 0 && (
          <div className="flex gap-2 flex-wrap mt-1">
            {message.sources.slice(0, 3).map((s, i) => (
              <div key={i} className="badge bg-white/5 border border-white/10 text-slate-400">
                <FileText className="w-3 h-3" />
                Source {i + 1} · {Math.round(s.score * 100)}% match
              </div>
            ))}
          </div>
        )}

        <span className="text-xs text-slate-600">
          {formatRelativeTime(message.created_at)}
        </span>
      </div>
    </motion.div>
  )
}

export default function ChatInterface({ selectedFile, conversationId, onConversationCreated }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [streamingContent, setStreamingContent] = useState('')
  const [convId, setConvId] = useState(conversationId || null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(false)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const sendMessage = async () => {
    if (!input.trim() || isStreaming || !selectedFile) return

    const userMsg = {
      role: 'user',
      content: input.trim(),
      created_at: new Date().toISOString(),
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsStreaming(true)
    setStreamingContent('')
    abortRef.current = false

    let accumulated = ''
    let sources = []
    let newConvId = convId

    await chatAPI.stream(
      { message: userMsg.content, file_id: selectedFile.id, conversation_id: convId },
      (chunk) => {
        if (abortRef.current) return
        if (typeof chunk === 'object') {
          if (chunk.sources) sources = chunk.sources
          if (chunk.conversationId) {
            newConvId = chunk.conversationId
            setConvId(newConvId)
            onConversationCreated?.(newConvId)
          }
        } else {
          accumulated += chunk
          setStreamingContent(accumulated)
        }
      },
      () => {
        // Done
        const aiMsg = {
          role: 'assistant',
          content: accumulated,
          sources,
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, aiMsg])
        setStreamingContent('')
        setIsStreaming(false)
      },
      (err) => {
        setIsStreaming(false)
        setStreamingContent('')
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `⚠️ Error: ${err}`,
          created_at: new Date().toISOString(),
        }])
      }
    )
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
          <Brain className="w-5 h-5 text-brand-400" />
        </div>
        <div>
          <h2 className="font-semibold text-white">DocuMind AI</h2>
          <p className="text-xs text-slate-500">
            {selectedFile
              ? `Chatting about: ${truncate(selectedFile.name, 40)}`
              : 'Select a file to start chatting'}
          </p>
        </div>
        {isStreaming && (
          <div className="ml-auto flex items-center gap-2 text-xs text-brand-400">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Generating...
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {messages.length === 0 && !isStreaming && (
          <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mb-4">
              <MessageSquare className="w-8 h-8 text-brand-400" />
            </div>
            <h3 className="font-display text-xl font-bold text-white mb-2">
              {selectedFile ? 'Start a conversation' : 'Select a file first'}
            </h3>
            <p className="text-slate-500 text-sm max-w-xs">
              {selectedFile
                ? `Ask anything about "${truncate(selectedFile.name, 35)}" and get instant AI answers`
                : 'Upload and select a PDF, audio, or video file from the sidebar to begin'}
            </p>
            {selectedFile && (
              <div className="mt-6 flex flex-col gap-2 w-full max-w-xs">
                {[
                  'Give me a summary of this document',
                  'What are the key insights?',
                  'What topics are discussed?',
                ].map(suggestion => (
                  <button
                    key={suggestion}
                    onClick={() => { setInput(suggestion); inputRef.current?.focus() }}
                    className="text-left px-4 py-2.5 rounded-xl glass border border-white/10 text-sm text-slate-400 hover:text-white hover:border-brand-500/30 transition-all"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}

        {/* Streaming */}
        {isStreaming && streamingContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-3"
          >
            <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
              <Brain className="w-4 h-4 text-brand-400" />
            </div>
            <div className="chat-bubble-ai max-w-[85%]">
              <div className="prose-ai">
                <ReactMarkdown>{streamingContent}</ReactMarkdown>
              </div>
              <span className="inline-block w-0.5 h-4 bg-brand-400 animate-pulse ml-0.5" />
            </div>
          </motion.div>
        )}

        {/* Typing indicator */}
        {isStreaming && !streamingContent && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-white/5">
        <div className="flex gap-3 items-end">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              id="chat-input"
              rows={1}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!selectedFile || isStreaming}
              placeholder={
                selectedFile
                  ? 'Ask a question about your document... (Enter to send)'
                  : 'Select a file to start chatting'
              }
              className="input-field resize-none min-h-[48px] max-h-32 overflow-y-auto pr-10"
              style={{ lineHeight: '1.5' }}
            />
          </div>

          <button
            id="chat-send-btn"
            onClick={isStreaming ? () => { abortRef.current = true; setIsStreaming(false) } : sendMessage}
            disabled={!selectedFile || (!input.trim() && !isStreaming)}
            className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-200 active:scale-95 ${
              isStreaming
                ? 'bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30'
                : 'btn-primary p-0'
            } disabled:opacity-30 disabled:cursor-not-allowed`}
          >
            {isStreaming
              ? <Square className="w-4 h-4" />
              : <Send className="w-4 h-4" />
            }
          </button>
        </div>
        <p className="text-xs text-slate-600 mt-2 text-center">
          DocuMind AI answers from your uploaded content only using RAG
        </p>
      </div>
    </div>
  )
}
