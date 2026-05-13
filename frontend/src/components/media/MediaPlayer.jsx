import React, { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Play, Pause, Volume2, VolumeX, SkipBack, SkipForward,
  Maximize, Download, Clock
} from 'lucide-react'
import { formatDuration } from '../../lib/utils'

export default function MediaPlayer({ src, fileType, segments = [], onTimestampClick }) {
  const mediaRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [muted, setMuted] = useState(false)
  const [activeSegment, setActiveSegment] = useState(null)

  const isVideo = fileType === 'video'

  useEffect(() => {
    const media = mediaRef.current
    if (!media) return

    const onTimeUpdate = () => {
      setCurrentTime(media.currentTime)
      // Find active segment
      const active = segments.findIndex(
        s => media.currentTime >= s.start && media.currentTime < s.end
      )
      setActiveSegment(active >= 0 ? active : null)
    }
    const onLoadedMetadata = () => setDuration(media.duration)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)

    media.addEventListener('timeupdate', onTimeUpdate)
    media.addEventListener('loadedmetadata', onLoadedMetadata)
    media.addEventListener('play', onPlay)
    media.addEventListener('pause', onPause)

    return () => {
      media.removeEventListener('timeupdate', onTimeUpdate)
      media.removeEventListener('loadedmetadata', onLoadedMetadata)
      media.removeEventListener('play', onPlay)
      media.removeEventListener('pause', onPause)
    }
  }, [segments])

  const togglePlay = () => {
    const media = mediaRef.current
    if (!media) return
    playing ? media.pause() : media.play()
  }

  const seek = (seconds) => {
    const media = mediaRef.current
    if (!media) return
    media.currentTime = Math.max(0, Math.min(seconds, duration))
  }

  const jumpToTimestamp = (seconds) => {
    seek(seconds)
    mediaRef.current?.play()
    onTimestampClick?.(seconds)
  }

  const progressPercent = duration ? (currentTime / duration) * 100 : 0

  return (
    <div className="glass-card">
      {/* Video element */}
      {isVideo ? (
        <div className="relative rounded-xl overflow-hidden mb-4 bg-black aspect-video">
          <video
            ref={mediaRef}
            src={src}
            className="w-full h-full object-contain"
            id="media-player-video"
          />
        </div>
      ) : (
        <audio ref={mediaRef} src={src} id="media-player-audio" />
      )}

      {/* Controls */}
      <div className="media-player-controls space-y-3">
        {/* Progress */}
        <div className="space-y-1">
          <input
            id="media-seek-bar"
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={e => seek(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          <button id="skip-back-btn" onClick={() => seek(currentTime - 10)} className="btn-icon">
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            id="play-pause-btn"
            onClick={togglePlay}
            className="w-12 h-12 rounded-xl bg-brand-500 hover:bg-brand-600 flex items-center justify-center text-white transition-all shadow-glow active:scale-95"
          >
            {playing
              ? <Pause className="w-5 h-5" />
              : <Play className="w-5 h-5 ml-0.5" />
            }
          </button>

          <button id="skip-fwd-btn" onClick={() => seek(currentTime + 10)} className="btn-icon">
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button onClick={() => setMuted(!muted)} className="btn-icon">
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : volume}
              onChange={e => {
                const v = Number(e.target.value)
                setVolume(v)
                if (mediaRef.current) mediaRef.current.volume = v
                setMuted(v === 0)
              }}
              className="w-20 accent-brand-500"
            />
          </div>
        </div>
      </div>

      {/* Segments / Transcript */}
      {segments.length > 0 && (
        <div className="mt-6 border-t border-white/5 pt-4">
          <h4 className="text-sm font-semibold text-slate-300 mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-400" />
            Transcript Segments
          </h4>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {segments.map((seg, i) => (
              <motion.div
                key={i}
                onClick={() => jumpToTimestamp(seg.start)}
                className={`flex gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 ${
                  activeSegment === i
                    ? 'bg-brand-500/20 border border-brand-500/30'
                    : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <span className="text-xs font-mono text-brand-400 flex-shrink-0 pt-0.5 w-16">
                  {seg.timestamp || formatDuration(seg.start)}
                </span>
                <p className={`text-xs leading-relaxed ${
                  activeSegment === i ? 'text-white' : 'text-slate-400'
                }`}>
                  {seg.text}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
