import React, { useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  FileText, Mic, Video, ArrowLeft, MessageSquare,
  Clock, Download, Loader, AlertCircle, Sparkles,
  FileSearch, BookOpen
} from 'lucide-react'
import { filesAPI, summaryAPI } from '../api/client'
import { formatFileSize, formatDuration, formatDate } from '../lib/utils'
import MediaPlayer from '../components/media/MediaPlayer'
import TimestampTimeline from '../components/media/TimestampTimeline'
import SummaryCard from '../components/summary/SummaryCard'

const TABS = ['Overview', 'Summary', 'Transcript', 'Media']

export default function FileDetail() {
  const { fileId } = useParams()
  const mediaRef = useRef(null)
  const [activeTab, setActiveTab] = useState('Overview')

  const { data: file, isLoading: fileLoading } = useQuery({
    queryKey: ['file', fileId],
    queryFn: () => filesAPI.list().then(r => r.data.find(f => f.id === fileId)),
  })

  const { data: transcript } = useQuery({
    queryKey: ['transcript', fileId],
    queryFn: () => filesAPI.getTranscript(fileId).then(r => r.data),
    enabled: file?.status === 'ready',
  })

  const { data: summary } = useQuery({
    queryKey: ['summary', fileId],
    queryFn: () => summaryAPI.get(fileId).then(r => r.data).catch(() => null),
    enabled: file?.status === 'ready',
  })

  const isMedia = file?.file_type === 'audio' || file?.file_type === 'video'
  const fileUrl = `/uploads/${fileId}/${file?.name || file?.original_name}`

  const icons = { pdf: FileText, audio: Mic, video: Video }
  const colors = { pdf: 'text-red-400', audio: 'text-purple-400', video: 'text-blue-400' }
  const FileIcon = icons[file?.file_type] || FileText

  if (fileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 text-brand-400 animate-spin" />
      </div>
    )
  }

  if (!file) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="font-display text-2xl font-bold text-white mb-2">File not found</h2>
          <Link to="/dashboard" className="btn-primary mt-4">← Go to Dashboard</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <Link to="/dashboard" className="btn-ghost mb-4 inline-flex">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center`}>
              <FileIcon className={`w-7 h-7 ${colors[file.file_type]}`} />
            </div>
            <div>
              <h1 className="font-display text-2xl font-black text-white mb-1">{file.name || file.original_name}</h1>
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span>{formatFileSize(file.size)}</span>
                {file.page_count && <span>{file.page_count} pages</span>}
                {file.duration && <span>{formatDuration(file.duration)}</span>}
                <span>{formatDate(file.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Link to={`/chat?file=${fileId}`} className="btn-primary">
              <MessageSquare className="w-4 h-4" />
              Chat with AI
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-white/5 rounded-xl mb-6 w-fit">
        {TABS.filter(t => {
          if (t === 'Media' && !isMedia) return false
          if (t === 'Transcript' && !isMedia && file.file_type !== 'pdf') return false
          return true
        }).map(tab => (
          <button
            key={tab}
            id={`tab-${tab.toLowerCase()}`}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab
                ? 'bg-brand-500 text-white shadow-glow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'Overview' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid lg:grid-cols-2 gap-6"
        >
          {/* File Info */}
          <div className="glass-card">
            <h3 className="font-display font-bold text-lg text-white mb-4">File Information</h3>
            <div className="space-y-3">
              {[
                { label: 'File name', value: file.name || file.original_name },
                { label: 'Type', value: file.file_type?.toUpperCase() },
                { label: 'Size', value: formatFileSize(file.size) },
                { label: 'Status', value: file.status },
                { label: 'Uploaded', value: formatDate(file.created_at) },
                file.page_count && { label: 'Pages', value: file.page_count },
                file.duration && { label: 'Duration', value: formatDuration(file.duration) },
              ].filter(Boolean).map(item => (
                <div key={item.label} className="flex justify-between py-2 border-b border-white/5 last:border-0">
                  <span className="text-slate-500 text-sm">{item.label}</span>
                  <span className="text-white text-sm font-medium">{String(item.value)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="glass-card">
            <h3 className="font-display font-bold text-lg text-white mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <Link to={`/chat?file=${fileId}`} className="flex items-center gap-4 p-4 rounded-xl bg-brand-500/10 border border-brand-500/20 hover:border-brand-500/40 transition-all group">
                <MessageSquare className="w-6 h-6 text-brand-400" />
                <div>
                  <div className="font-semibold text-white text-sm">Chat with AI</div>
                  <div className="text-xs text-slate-500">Ask questions about this file</div>
                </div>
              </Link>
              <button
                onClick={() => setActiveTab('Summary')}
                className="w-full flex items-center gap-4 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 hover:border-yellow-500/40 transition-all group text-left"
              >
                <Sparkles className="w-6 h-6 text-yellow-400" />
                <div>
                  <div className="font-semibold text-white text-sm">Generate Summary</div>
                  <div className="text-xs text-slate-500">Get AI-powered insights</div>
                </div>
              </button>
              {isMedia && (
                <button
                  onClick={() => setActiveTab('Media')}
                  className="w-full flex items-center gap-4 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:border-blue-500/40 transition-all group text-left"
                >
                  <Video className="w-6 h-6 text-blue-400" />
                  <div>
                    <div className="font-semibold text-white text-sm">View Media Player</div>
                    <div className="text-xs text-slate-500">Play with transcript</div>
                  </div>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'Summary' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <SummaryCard fileId={fileId} existingSummary={summary} />
            </div>
            {summary?.timestamps?.length > 0 && (
              <TimestampTimeline
                timestamps={summary.timestamps}
                onJump={(sec) => {
                  setActiveTab('Media')
                }}
              />
            )}
          </div>
        </motion.div>
      )}

      {activeTab === 'Transcript' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass-card">
            <h3 className="font-display font-bold text-lg text-white mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-brand-400" />
              {isMedia ? 'Transcript' : 'Document Text'}
            </h3>
            {!transcript ? (
              <div className="text-center py-8">
                <Loader className="w-6 h-6 text-brand-400 animate-spin mx-auto mb-3" />
                <p className="text-slate-500 text-sm">Loading content...</p>
              </div>
            ) : (
              <div className="max-h-[600px] overflow-y-auto space-y-2 pr-2">
                {isMedia && transcript.segments?.length > 0
                  ? transcript.segments.map((seg, i) => (
                    <div key={i} className="flex gap-4 py-2 border-b border-white/5">
                      <span className="font-mono text-xs text-brand-400 w-16 flex-shrink-0 pt-0.5">
                        {seg.timestamp || ''}
                      </span>
                      <p className="text-sm text-slate-300 leading-relaxed">{seg.text}</p>
                    </div>
                  ))
                  : (
                    <p className="text-sm text-slate-400 leading-relaxed whitespace-pre-line">
                      {transcript.content}
                    </p>
                  )
                }
              </div>
            )}
          </div>
        </motion.div>
      )}

      {activeTab === 'Media' && isMedia && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="grid lg:grid-cols-2 gap-6">
            <MediaPlayer
              src={fileUrl}
              fileType={file.file_type}
              segments={transcript?.segments || []}
            />
            {summary?.timestamps?.length > 0 && (
              <TimestampTimeline
                timestamps={summary.timestamps}
                onJump={(sec) => {
                  const media = document.getElementById(`media-player-${file.file_type}`)
                  if (media) { media.currentTime = sec; media.play() }
                }}
              />
            )}
          </div>
        </motion.div>
      )}
    </div>
  )
}
