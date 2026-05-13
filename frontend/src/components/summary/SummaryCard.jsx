import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, ChevronDown, ChevronUp, Lightbulb, List,
  BookOpen, Tag, Loader, AlertCircle
} from 'lucide-react'
import { summaryAPI } from '../../api/client'

export default function SummaryCard({ fileId, existingSummary }) {
  const [summary, setSummary] = useState(existingSummary || null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState({
    detailed: false,
    insights: true,
    bullets: true,
  })

  const generateSummary = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await summaryAPI.generate(fileId)
      setSummary(res.data)
    } catch (err) {
      if (err.response?.status === 404) {
        // Try to get existing
        try {
          const res = await summaryAPI.get(fileId)
          setSummary(res.data)
        } catch {
          setError(err.response?.data?.detail || 'Failed to generate summary')
        }
      } else {
        setError(err.response?.data?.detail || 'Failed to generate summary')
      }
    }
    setLoading(false)
  }

  if (!summary && !loading) {
    return (
      <div className="glass-card text-center py-8">
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 mx-auto flex items-center justify-center mb-4">
          <Sparkles className="w-7 h-7 text-brand-400" />
        </div>
        <h3 className="font-display font-bold text-xl text-white mb-2">AI Summary</h3>
        <p className="text-slate-500 text-sm mb-6">Generate an intelligent summary with key insights and topics</p>
        {error && (
          <div className="flex items-center justify-center gap-2 text-red-400 text-sm mb-4">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}
        <button
          id="generate-summary-btn"
          onClick={generateSummary}
          className="btn-primary"
        >
          <Sparkles className="w-4 h-4" />
          Generate AI Summary
        </button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="glass-card text-center py-12">
        <Loader className="w-8 h-8 text-brand-400 animate-spin mx-auto mb-4" />
        <p className="text-slate-400 font-medium">Generating AI summary...</p>
        <p className="text-slate-600 text-sm mt-1">This may take a few moments</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Short Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card border border-brand-500/20"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-brand-400" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white">Overview</h3>
            <p className="text-xs text-slate-500">Quick summary</p>
          </div>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed">{summary.short_summary}</p>

        {/* Detailed Summary */}
        <button
          onClick={() => setExpanded(e => ({ ...e, detailed: !e.detailed }))}
          className="mt-4 flex items-center gap-2 text-brand-400 text-sm hover:text-brand-300 transition-colors"
        >
          {expanded.detailed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {expanded.detailed ? 'Show less' : 'Read detailed summary'}
        </button>

        <AnimatePresence>
          {expanded.detailed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-white/5">
                <p className="text-slate-400 text-sm leading-relaxed">{summary.detailed_summary}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Key Insights */}
      {summary.key_insights?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card"
        >
          <button
            className="w-full flex items-center gap-3 mb-4"
            onClick={() => setExpanded(e => ({ ...e, insights: !e.insights }))}
          >
            <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-yellow-400" />
            </div>
            <div className="text-left flex-1">
              <h3 className="font-display font-bold text-white">Key Insights</h3>
              <p className="text-xs text-slate-500">{summary.key_insights.length} insights</p>
            </div>
            {expanded.insights ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>

          <AnimatePresence>
            {expanded.insights && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2 overflow-hidden"
              >
                {summary.key_insights.map((insight, i) => (
                  <li key={i} className="flex gap-3 text-sm text-slate-300">
                    <span className="text-yellow-400 font-bold flex-shrink-0">→</span>
                    {insight}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Bullet Points */}
      {summary.bullet_points?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card"
        >
          <button
            className="w-full flex items-center gap-3 mb-4"
            onClick={() => setExpanded(e => ({ ...e, bullets: !e.bullets }))}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <List className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-left flex-1">
              <h3 className="font-display font-bold text-white">Main Points</h3>
              <p className="text-xs text-slate-500">{summary.bullet_points.length} points</p>
            </div>
            {expanded.bullets ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
          </button>

          <AnimatePresence>
            {expanded.bullets && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-2 overflow-hidden"
              >
                {summary.bullet_points.map((point, i) => (
                  <li key={i} className="flex gap-3 text-sm text-slate-300">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    {point}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Topics */}
      {summary.topics?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
              <Tag className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="font-display font-bold text-white">Topics Covered</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {summary.topics.map((topic, i) => (
              <span
                key={i}
                className="badge bg-purple-500/10 border border-purple-500/20 text-purple-300"
              >
                {topic}
              </span>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
