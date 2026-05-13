import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard, Upload, FileText, Mic, Video, MessageSquare,
  Trash2, Clock, Search, Sparkles, TrendingUp, Users, Brain,
  CheckCircle, AlertCircle, Loader, Plus, X, RefreshCw
} from 'lucide-react'
import { filesAPI } from '../api/client'
import { formatFileSize, formatRelativeTime, getFileIcon } from '../lib/utils'
import DropZone from '../components/upload/DropZone'
import useAuthStore from '../store/authStore'

const StatCard = ({ icon: Icon, label, value, color, bg }) => (
  <div className="glass-card">
    <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
      <Icon className={`w-5 h-5 ${color}`} />
    </div>
    <div className="font-display text-3xl font-black text-white mb-1">{value}</div>
    <div className="text-sm text-slate-500">{label}</div>
  </div>
)

function FileCard({ file, onDelete }) {
  const fileIcons = { pdf: FileText, audio: Mic, video: Video }
  const fileColors = { pdf: 'text-red-400', audio: 'text-purple-400', video: 'text-blue-400' }
  const fileBgs = { pdf: 'bg-red-500/10', audio: 'bg-purple-500/10', video: 'bg-blue-500/10' }
  const Icon = fileIcons[file.file_type] || FileText

  const StatusBadge = () => {
    if (file.status === 'ready') return <span className="badge-ready"><CheckCircle className="w-3 h-3" />Ready</span>
    if (file.status === 'processing') return <span className="badge-processing"><Loader className="w-3 h-3 animate-spin" />Processing</span>
    if (file.status === 'uploading') return <span className="badge-processing"><Loader className="w-3 h-3 animate-spin" />Uploading</span>
    if (file.status === 'failed') return <span className="badge-failed"><AlertCircle className="w-3 h-3" />Failed</span>
    return null
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-card hover-lift group"
    >
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-xl ${fileBgs[file.file_type]} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-6 h-6 ${fileColors[file.file_type]}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-semibold text-white text-sm truncate">{file.name || file.original_name}</h3>
            <button
              id={`delete-file-${file.id}`}
              onClick={() => onDelete(file.id)}
              className="btn-icon text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <StatusBadge />
            <span className="text-xs text-slate-500">{formatFileSize(file.size)}</span>
            {file.page_count && <span className="text-xs text-slate-500">{file.page_count} pages</span>}
            {file.duration && <span className="text-xs text-slate-500">{Math.round(file.duration / 60)}m {Math.round(file.duration % 60)}s</span>}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-600 flex items-center gap-1">
              <Clock className="w-3 h-3" /> {formatRelativeTime(file.created_at)}
            </span>

            {file.status === 'ready' && (
              <div className="flex gap-2">
                <Link
                  to={`/chat?file=${file.id}`}
                  id={`chat-file-${file.id}`}
                  className="badge bg-brand-500/20 border border-brand-500/30 text-brand-400 hover:bg-brand-500/30 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-3 h-3" /> Chat
                </Link>
                <Link
                  to={`/files/${file.id}`}
                  id={`view-file-${file.id}`}
                  className="badge bg-white/5 border border-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  View
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [showUpload, setShowUpload] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const { data: files = [], isLoading, refetch } = useQuery({
    queryKey: ['files'],
    queryFn: () => filesAPI.list().then(r => r.data),
    refetchInterval: 5000, // Poll every 5s for processing status
  })

  const deleteMutation = useMutation({
    mutationFn: filesAPI.delete,
    onSuccess: () => queryClient.invalidateQueries(['files']),
  })

  const filteredFiles = files.filter(f =>
    !searchQuery || f.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const stats = {
    total: files.length,
    pdfs: files.filter(f => f.file_type === 'pdf').length,
    audios: files.filter(f => f.file_type === 'audio').length,
    videos: files.filter(f => f.file_type === 'video').length,
  }

  return (
    <div className="min-h-screen p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="font-display text-3xl font-black text-white">
              Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0]}</span> 👋
            </h1>
            <p className="text-slate-400 mt-1">Your AI-powered document hub</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => refetch()}
              className="btn-icon"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              id="upload-btn"
              onClick={() => setShowUpload(!showUpload)}
              className="btn-primary"
            >
              {showUpload ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showUpload ? 'Close' : 'Upload Files'}
            </button>
          </div>
        </div>
      </div>

      {/* Upload Zone */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-8"
          >
            <DropZone onUploaded={() => { queryClient.invalidateQueries(['files']); refetch() }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FileText} label="Total Files" value={stats.total} color="text-brand-400" bg="bg-brand-500/10" />
        <StatCard icon={FileText} label="PDF Documents" value={stats.pdfs} color="text-red-400" bg="bg-red-500/10" />
        <StatCard icon={Mic} label="Audio Files" value={stats.audios} color="text-purple-400" bg="bg-purple-500/10" />
        <StatCard icon={Video} label="Video Files" value={stats.videos} color="text-blue-400" bg="bg-blue-500/10" />
      </div>

      {/* Files Section */}
      <div className="glass-card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display font-bold text-xl text-white">My Files</h2>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              id="file-search"
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search files..."
              className="input-field pl-9 py-2 text-sm w-64"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
              <Upload className="w-8 h-8 text-slate-600" />
            </div>
            <h3 className="font-display font-bold text-xl text-white mb-2">No files yet</h3>
            <p className="text-slate-500 text-sm mb-6">
              {searchQuery ? 'No files match your search' : 'Upload a PDF, audio, or video to get started'}
            </p>
            {!searchQuery && (
              <button onClick={() => setShowUpload(true)} className="btn-primary">
                <Plus className="w-4 h-4" />
                Upload your first file
              </button>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence>
              {filteredFiles.map(file => (
                <FileCard
                  key={file.id}
                  file={file}
                  onDelete={(id) => deleteMutation.mutate(id)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Quick Start Banner */}
      {files.length === 0 && !isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 glass-card border border-brand-500/20 glow-brand text-center py-10"
        >
          <Brain className="w-12 h-12 text-brand-400 mx-auto mb-4" />
          <h3 className="font-display text-2xl font-bold text-white mb-2">
            Ready to experience <span className="gradient-text">DocuMind AI</span>?
          </h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
            Upload any PDF, audio recording, or video and start asking questions. Our AI will extract insights in seconds.
          </p>
          <div className="flex items-center justify-center gap-4">
            <button onClick={() => setShowUpload(true)} className="btn-primary">
              <Sparkles className="w-4 h-4" />
              Upload & Analyze
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
