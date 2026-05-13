import React from 'react'
import { motion } from 'framer-motion'
import { Clock, Play } from 'lucide-react'

export default function TimestampTimeline({ timestamps = [], onJump }) {
  if (!timestamps.length) return null

  return (
    <div className="glass-card">
      <h3 className="font-display font-bold text-lg text-white mb-6 flex items-center gap-2">
        <Clock className="w-5 h-5 text-brand-400" />
        Topic Timeline
      </h3>

      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-5 top-0 bottom-0 w-px bg-gradient-to-b from-brand-500 via-brand-500/30 to-transparent" />

        <div className="space-y-4">
          {timestamps.map((ts, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="relative flex gap-4 pl-12"
            >
              {/* Dot */}
              <div className="absolute left-3.5 top-2.5 w-3 h-3 rounded-full bg-brand-500 border-2 border-surface shadow-glow" />

              <div
                className="flex-1 glass p-4 cursor-pointer hover:border-brand-500/30 transition-all group"
                onClick={() => onJump?.(ts.seconds)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white text-sm mb-1">{ts.topic}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{ts.description}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-mono text-xs text-brand-400 bg-brand-500/10 px-2 py-1 rounded-lg">
                      {ts.timestamp}
                    </span>
                    <button
                      id={`jump-to-ts-${i}`}
                      className="w-7 h-7 rounded-lg bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Play className="w-3 h-3 ml-0.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
