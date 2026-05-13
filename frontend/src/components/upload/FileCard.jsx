import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FileText, Mic, Video, Clock, Trash2, MessageSquare,
  CheckCircle, AlertCircle, Loader, Sparkles
} from 'lucide-react'
import { formatFileSize, formatDate } from '../../lib/utils'

const FILE_ICONS = {
  pdf: { Icon: FileText, color: 'text-red-400', bg: 'bg-red-400/10' },
  audio: { Icon: Mic, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  video: { Icon: Video, color: 'text-blue-400', bg: 'bg-blue-400/10' },
}

const STATUS_CONFIG = {
  uploading: { label: 'Uploading...', color: 'text-yellow-400', Icon: Loader, spin: true },
  processing: { label: 'Processing...', color: 'text-brand-400', Icon: Loader, spin: true },
  ready: { label: 'Ready', color: 'text-emerald-400', Icon: CheckCircle, spin: false },
  error: { label: 'Error', color: 'text-red-400', Icon: AlertCircle, spin: false },
}

export default function FileCard({ file, onDelete, index = 0 }) {
  const fileType = FILE_ICONS[file.file_type] || FILE_ICONS.pdf
  const status = STATUS_CONFIG[file.status] || STATUS_CONFIG.ready
  const StatusIcon = status.Icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="glass rounded-xl p-4 border border-white/5 hover:border-brand-500/30 transition-all group"
    >
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-10 h-10 rounded-lg ${fileType.bg} flex items-center justify-center flex-shrink-0`}>
          <fileType.Icon className={`w-5 h-5 ${fileType.color}`} />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-white truncate group-hover:text-brand-300 transition-colors">
            {file.filename}
          </h3>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-slate-500">{formatFileSize(file.file_size)}</span>
            <span className="text-slate-700">•</span>
            <span className="text-xs text-slate-500 capitalize">{file.file_type}</span>
          </div>
        </div>

        {/* Status badge */}
        <div className={`flex items-center gap-1 text-xs ${status.color} flex-shrink-0`}>
          <StatusIcon className={`w-3.5 h-3.5 ${status.spin ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{status.label}</span>
        </div>
      </div>

      {/* Processing progress bar */}
      {(file.status === 'uploading' || file.status === 'processing') && (
        <div className="h-1 bg-surface-100 rounded-full mb-3 overflow-hidden">
          <motion.div
            className="h-full bg-brand-500 rounded-full"
            animate={{ width: file.status === 'uploading' ? '60%' : '90%' }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
      )}

      {/* Meta info */}
      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
        <Clock className="w-3 h-3" />
        <span>{formatDate(file.created_at)}</span>
        {file.chunk_count && (
          <>
            <span className="text-slate-700">•</span>
            <Sparkles className="w-3 h-3 text-brand-500" />
            <span>{file.chunk_count} chunks indexed</span>
          </>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Link
          to={`/files/${file._id || file.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg
            bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 text-xs font-medium transition-colors"
        >
          <FileText className="w-3.5 h-3.5" />
          View Details
        </Link>

        <Link
          to={`/chat?file=${file._id || file.id}`}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg
            bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-medium transition-colors"
          title="Chat with this file"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Chat
        </Link>

        {onDelete && (
          <button
            onClick={() => onDelete(file._id || file.id)}
            className="flex items-center justify-center p-1.5 rounded-lg
              bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-medium transition-colors"
            title="Delete file"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </motion.div>
  )
}
