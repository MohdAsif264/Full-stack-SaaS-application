import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  Search, FileText, Mic, Video, Clock, Sparkles,
  SlidersHorizontal, X, Loader, AlertCircle, ExternalLink
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { searchAPI } from '../api/client'
import { formatDate } from '../lib/utils'

const FILE_TYPE_ICONS = {
  pdf: { Icon: FileText, color: 'text-red-400', bg: 'bg-red-400/10' },
  audio: { Icon: Mic, color: 'text-purple-400', bg: 'bg-purple-400/10' },
  video: { Icon: Video, color: 'text-blue-400', bg: 'bg-blue-400/10' },
}

function ResultCard({ result, index }) {
  const ft = FILE_TYPE_ICONS[result.file_type] || FILE_TYPE_ICONS.pdf

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05 }}
      className="glass rounded-xl p-4 border border-white/5 hover:border-brand-500/30 transition-all group"
    >
      <div className="flex items-start gap-3">
        {/* File type icon */}
        <div className={`w-9 h-9 rounded-lg ${ft.bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
          <ft.Icon className={`w-4 h-4 ${ft.color}`} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Source file name */}
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-brand-400 truncate">{result.filename}</span>
            <span className="text-slate-700">•</span>
            <span className="text-xs text-slate-500 capitalize">{result.file_type}</span>
            {result.timestamp && (
              <>
                <span className="text-slate-700">•</span>
                <Clock className="w-3 h-3 text-slate-500" />
                <span className="text-xs text-slate-500">{result.timestamp}</span>
              </>
            )}
          </div>

          {/* Matched text */}
          <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
            {result.content}
          </p>

          {/* Score */}
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-brand-400" />
              <span className="text-xs text-slate-500">
                Relevance: {Math.round((result.score || 0.8) * 100)}%
              </span>
            </div>
            <div
              className="h-1.5 flex-1 bg-surface-100 rounded-full overflow-hidden"
            >
              <motion.div
                className="h-full bg-brand-500 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${Math.round((result.score || 0.8) * 100)}%` }}
                transition={{ duration: 0.6, delay: index * 0.05 + 0.2 }}
              />
            </div>
          </div>
        </div>

        {/* Open file */}
        <Link
          to={`/files/${result.file_id}`}
          className="btn-icon text-slate-500 hover:text-brand-400 opacity-0 group-hover:opacity-100 transition-all flex-shrink-0"
          title="Open file"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>
      </div>
    </motion.div>
  )
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [fileType, setFileType] = useState('all')
  const [topK, setTopK] = useState(10)
  const [showFilters, setShowFilters] = useState(false)

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 500)
    return () => clearTimeout(t)
  }, [query])

  const { data, isLoading, isError } = useQuery({
    queryKey: ['search', debouncedQuery, fileType, topK],
    queryFn: () =>
      searchAPI.search({
        q: debouncedQuery,
        file_type: fileType !== 'all' ? fileType : undefined,
        top_k: topK,
      }),
    enabled: debouncedQuery.trim().length > 2,
    staleTime: 10000,
  })

  const results = data?.data?.results || []

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Search Header */}
      <div className="flex-shrink-0 p-6 border-b border-white/5">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-display font-bold text-white mb-1">
            Semantic Search
          </h1>
          <p className="text-sm text-slate-500 mb-5">
            Search by meaning across all your uploaded files — not just keywords.
          </p>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              id="search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try: "How was authentication implemented?" or "Docker deployment steps"'
              className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-surface-50 border border-white/5
                focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/20 text-white
                placeholder:text-slate-600 transition-all text-sm outline-none"
              autoFocus
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="btn-icon text-slate-500 hover:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`btn-icon transition-colors ${showFilters ? 'text-brand-400' : 'text-slate-500 hover:text-slate-300'}`}
                title="Filters"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filters */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/5">
                  {/* File type */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Type:</span>
                    {['all', 'pdf', 'audio', 'video'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setFileType(t)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors capitalize
                          ${fileType === t
                            ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                            : 'bg-surface-50 text-slate-500 hover:text-slate-300 border border-white/5'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {/* Top K */}
                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-xs text-slate-500">Results:</span>
                    {[5, 10, 20].map((k) => (
                      <button
                        key={k}
                        onClick={() => setTopK(k)}
                        className={`w-8 h-6 rounded text-xs font-medium transition-colors
                          ${topK === k
                            ? 'bg-brand-500/20 text-brand-400 border border-brand-500/30'
                            : 'bg-surface-50 text-slate-500 hover:text-slate-300 border border-white/5'}`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-3">

          {/* Idle state */}
          {!debouncedQuery && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="w-16 h-16 rounded-2xl bg-brand-500/10 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-brand-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Semantic Search</h3>
              <p className="text-sm text-slate-500 max-w-sm mx-auto">
                Type at least 3 characters to search across all your uploaded files
                using AI-powered vector similarity.
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-6">
                {[
                  'How was login implemented?',
                  'Docker deployment steps',
                  'Authentication security',
                  'What is RAG?',
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => setQuery(q)}
                    className="px-3 py-1.5 rounded-full bg-surface-50 border border-white/5
                      text-xs text-slate-400 hover:text-brand-400 hover:border-brand-500/30 transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Loading */}
          {isLoading && debouncedQuery && (
            <div className="flex flex-col items-center gap-3 py-16">
              <Loader className="w-7 h-7 text-brand-400 animate-spin" />
              <p className="text-sm text-slate-500">Searching across your files…</p>
            </div>
          )}

          {/* Error */}
          {isError && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-400">Search failed. Please try again.</p>
            </div>
          )}

          {/* No results */}
          {!isLoading && !isError && debouncedQuery && results.length === 0 && (
            <div className="text-center py-16">
              <Search className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">
                No results found for <span className="text-white">"{debouncedQuery}"</span>
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Try different keywords or upload more files.
              </p>
            </div>
          )}

          {/* Results count */}
          {results.length > 0 && (
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500">
                {results.length} result{results.length !== 1 ? 's' : ''} for{' '}
                <span className="text-brand-400">"{debouncedQuery}"</span>
              </span>
              <span className="text-xs text-slate-600">Vector similarity search</span>
            </div>
          )}

          {/* Result cards */}
          {results.map((result, i) => (
            <ResultCard key={`${result.file_id}-${i}`} result={result} index={i} />
          ))}
        </div>
      </div>
    </div>
  )
}
