import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText, Mic, Video, MessageSquare, Clock, ChevronRight,
  Plus, Search, Trash2, Brain
} from 'lucide-react'
import { filesAPI, chatAPI } from '../api/client'
import { formatRelativeTime, formatFileSize, truncate } from '../lib/utils'
import ChatInterface from '../components/chat/ChatInterface'

function FileItem({ file, selected, onClick }) {
  const icons = { pdf: FileText, audio: Mic, video: Video }
  const colors = { pdf: 'text-red-400', audio: 'text-purple-400', video: 'text-blue-400' }
  const Icon = icons[file.file_type] || FileText

  return (
    <div
      id={`file-item-${file.id}`}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
        selected
          ? 'bg-brand-500/20 border border-brand-500/30'
          : 'hover:bg-white/5 border border-transparent'
      }`}
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${colors[file.file_type]}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-medium truncate ${selected ? 'text-white' : 'text-slate-300'}`}>
          {truncate(file.name || file.original_name, 30)}
        </p>
        <p className="text-xs text-slate-600">{formatRelativeTime(file.created_at)}</p>
      </div>
      {file.status !== 'ready' && (
        <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
      )}
    </div>
  )
}

export default function Chat() {
  const [searchParams] = useSearchParams()
  const preselectedId = searchParams.get('file')

  const { data: files = [] } = useQuery({
    queryKey: ['files'],
    queryFn: () => filesAPI.list().then(r => r.data),
    refetchInterval: 8000,
  })

  const { data: conversations = [] } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatAPI.listConversations().then(r => r.data),
    refetchInterval: 10000,
  })

  const readyFiles = files.filter(f => f.status === 'ready')

  const [selectedFile, setSelectedFile] = useState(null)
  const [conversationId, setConversationId] = useState(null)
  const [sidebarSearch, setSidebarSearch] = useState('')

  useEffect(() => {
    if (preselectedId && readyFiles.length) {
      const f = readyFiles.find(f => f.id === preselectedId)
      if (f) setSelectedFile(f)
    } else if (!selectedFile && readyFiles.length) {
      setSelectedFile(readyFiles[0])
    }
  }, [readyFiles, preselectedId])

  const filteredFiles = readyFiles.filter(f =>
    !sidebarSearch || f.name?.toLowerCase().includes(sidebarSearch.toLowerCase())
  )

  return (
    <div className="flex h-screen overflow-hidden">
      {/* ── Left Sidebar ─────────────────────────────── */}
      <div className="w-72 flex-shrink-0 border-r border-white/5 flex flex-col">
        {/* Files */}
        <div className="p-4 border-b border-white/5">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Your Files</h3>
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-600" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={e => setSidebarSearch(e.target.value)}
              placeholder="Search files..."
              className="input-field pl-8 py-2 text-xs"
            />
          </div>
          <div className="space-y-1 max-h-52 overflow-y-auto">
            {filteredFiles.length === 0 ? (
              <p className="text-xs text-slate-600 text-center py-4">No ready files</p>
            ) : (
              filteredFiles.map(file => (
                <FileItem
                  key={file.id}
                  file={file}
                  selected={selectedFile?.id === file.id}
                  onClick={() => {
                    setSelectedFile(file)
                    setConversationId(null)
                  }}
                />
              ))
            )}
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 p-4 overflow-y-auto">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Recent Chats</h3>
          {conversations.length === 0 ? (
            <div className="text-center py-6">
              <MessageSquare className="w-8 h-8 text-slate-700 mx-auto mb-2" />
              <p className="text-xs text-slate-600">No conversations yet</p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map(conv => (
                <div
                  key={conv.id}
                  id={`conv-${conv.id}`}
                  onClick={() => {
                    setConversationId(conv.id)
                    const file = files.find(f => f.id === conv.file_id)
                    if (file) setSelectedFile(file)
                  }}
                  className={`px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                    conversationId === conv.id
                      ? 'bg-brand-500/20 border border-brand-500/30'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <p className={`text-xs font-medium truncate ${conversationId === conv.id ? 'text-white' : 'text-slate-300'}`}>
                    {truncate(conv.title, 30)}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-600">{conv.file_name}</span>
                    <span className="text-xs text-slate-700">·</span>
                    <span className="text-xs text-slate-600">{formatRelativeTime(conv.updated_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* New Chat */}
        <div className="p-4 border-t border-white/5">
          <button
            id="new-chat-btn"
            onClick={() => setConversationId(null)}
            className="btn-secondary w-full justify-center text-sm"
          >
            <Plus className="w-4 h-4" /> New Chat
          </button>
        </div>
      </div>

      {/* ── Chat Area ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <ChatInterface
          selectedFile={selectedFile}
          conversationId={conversationId}
          onConversationCreated={(id) => setConversationId(id)}
        />
      </div>
    </div>
  )
}
