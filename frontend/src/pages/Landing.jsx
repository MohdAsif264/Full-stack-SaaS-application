import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain, Upload, MessageSquare, FileText, Mic, Video,
  Zap, Shield, Search, ChevronRight, Star, Play,
  ArrowRight, Sparkles, Globe, TrendingUp, Users
} from 'lucide-react'

const features = [
  {
    icon: FileText,
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    title: 'PDF Intelligence',
    desc: 'Extract insights from any PDF. Ask questions, get summaries, and search semantically through entire documents.'
  },
  {
    icon: Mic,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
    title: 'Audio Transcription',
    desc: 'Whisper-powered transcription with precise timestamps. Turn any audio into searchable, queryable content.'
  },
  {
    icon: Video,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/20',
    title: 'Video Analysis',
    desc: 'Analyze video content, extract key topics, and jump to exact moments with AI-detected timestamps.'
  },
  {
    icon: MessageSquare,
    color: 'text-brand-400',
    bg: 'bg-brand-500/10',
    border: 'border-brand-500/20',
    title: 'RAG Chatbot',
    desc: 'Chat with your documents using GPT-4o. Get streaming responses grounded in your uploaded content.'
  },
  {
    icon: Search,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    title: 'Semantic Search',
    desc: 'FAISS-powered vector search understands meaning, not just keywords. Find anything in seconds.'
  },
  {
    icon: Zap,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20',
    title: 'AI Summaries',
    desc: 'Generate instant short & detailed summaries, key insights, bullet points, and topic breakdowns.'
  },
]

const stats = [
  { icon: Users, value: '10K+', label: 'Active Users' },
  { icon: FileText, value: '500K+', label: 'Documents Processed' },
  { icon: MessageSquare, value: '2M+', label: 'AI Conversations' },
  { icon: TrendingUp, value: '99.9%', label: 'Uptime SLA' },
]

const testimonials = [
  {
    name: 'Sarah Chen',
    role: 'Product Manager at Linear',
    avatar: 'SC',
    text: 'DocuMind transformed how our team handles meeting recordings. We save 3 hours per week extracting action items.',
  },
  {
    name: 'Marcus Rodriguez',
    role: 'Research Lead at OpenAI',
    avatar: 'MR',
    text: 'The semantic search is incredible. It finds relevant sections in 200-page research papers instantly.',
  },
  {
    name: 'Priya Patel',
    role: 'CTO at Vercel-backed startup',
    avatar: 'PP',
    text: 'Best AI document tool I\'ve used. The streaming chat feels magical and the timestamp feature is a game changer.',
  },
]

const FloatingOrb = ({ className, delay = 0 }) => (
  <motion.div
    className={`absolute rounded-full blur-3xl opacity-20 pointer-events-none ${className}`}
    animate={{
      y: [0, -30, 0],
      scale: [1, 1.1, 1],
    }}
    transition={{ duration: 8, repeat: Infinity, delay, ease: 'easeInOut' }}
  />
)

export default function Landing() {
  const navigate = useNavigate()
  const [activeDemo, setActiveDemo] = useState(0)

  const demoMessages = [
    { role: 'user', text: 'What did the speaker say about authentication at the start?' },
    { role: 'ai', text: 'At **[00:02:34]**, the speaker introduced JWT authentication, explaining that tokens are signed with a secret key and expire after 7 days. They emphasized stateless session management as a key advantage...' },
    { role: 'user', text: 'Summarize the key security concerns mentioned' },
    { role: 'ai', text: '**Key Security Concerns:**\n\n• Token expiry and refresh strategy\n• HTTPS enforcement for all endpoints\n• Rate limiting on auth routes\n• CORS configuration for production...' },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveDemo(prev => (prev + 1) % Math.ceil(demoMessages.length / 2))
    }, 3000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-surface animated-bg text-white overflow-x-hidden">
      {/* ── Navbar ─────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow-glow">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg">DocuMind AI</span>
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
            {['Features', 'Pricing', 'Docs', 'Blog'].map(item => (
              <a key={item} href={item === 'Features' ? '#features' : '#'} className="hover:text-white transition-colors">{item}</a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Link to="/login" className="btn-ghost text-slate-300">Sign In</Link>
            <Link to="/register" className="btn-primary">
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────── */}
      <section className="relative pt-48 pb-20 px-6 overflow-hidden">
        <FloatingOrb className="w-96 h-96 bg-brand-500 top-20 -left-32" delay={0} />
        <FloatingOrb className="w-80 h-80 bg-emerald-500 top-40 -right-24" delay={2} />
        <FloatingOrb className="w-64 h-64 bg-purple-500 bottom-0 left-1/3" delay={4} />

        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-brand-500/30 bg-brand-500/10 text-brand-300 text-sm font-medium mb-8">
              <Sparkles className="w-4 h-4" />
              Powered by GPT-4o + FAISS Semantic Search
            </div>

            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-black leading-tight mb-8">
              <span className="gradient-text">Intelligence</span>
              <br />
              <span className="text-white">for Every</span>
              <br />
              <span className="gradient-text-warm">Document</span>
            </h1>

            <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-12 leading-relaxed">
              Upload PDFs, audio, and video. Chat with your content using AI, extract timestamps,
              generate summaries, and search semantically — all in one enterprise-grade platform.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register" className="btn-primary text-base px-8 py-4">
                <Sparkles className="w-5 h-5" />
                Start for Free
                <ArrowRight className="w-5 h-5" />
              </Link>
              <button className="btn-secondary text-base px-8 py-4">
                <Play className="w-5 h-5" />
                Watch Demo
              </button>
            </div>

            <p className="text-sm text-slate-600 mt-6">No credit card required · 14-day free trial</p>
          </motion.div>

          {/* Demo Chat Preview */}
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-24 w-full glass-card max-w-2xl mx-auto text-left relative z-20"
          >
            <div className="flex items-center gap-2 mb-6">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="ml-2 text-xs text-slate-500 font-mono">DocuMind AI — Meeting Transcript</span>
            </div>

            <AnimatePresence mode="wait">
              {demoMessages.slice(activeDemo * 2, (activeDemo * 2) + 2).map((msg, i) => (
                <motion.div
                  key={`${activeDemo}-${i}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.2 }}
                  className={`flex gap-3 mb-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'ai' && (
                    <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center flex-shrink-0">
                      <Brain className="w-4 h-4 text-brand-400" />
                    </div>
                  )}
                  <div className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}>
                    <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <div className="flex gap-2 mt-4">
              <input
                readOnly
                value="Ask anything about your document..."
                className="input-field flex-1 cursor-not-allowed opacity-50"
              />
              <button className="btn-primary px-4">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Stats ───────────────────────────────────── */}
      <section className="py-32 px-6 border-y border-white/5">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <stat.icon className="w-6 h-6 text-brand-400 mx-auto mb-2" />
              <div className="font-display text-4xl font-black gradient-text mb-1">{stat.value}</div>
              <div className="text-sm text-slate-500">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ────────────────────────────────── */}
      <section id="features" className="py-32 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-5xl font-black mb-4">
              Everything you need for
              <span className="gradient-text"> intelligent documents</span>
            </h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              A complete AI platform for document analysis, media transcription, and intelligent Q&A
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`glass-card border ${f.border} hover-lift`}
              >
                <div className={`w-12 h-12 rounded-2xl ${f.bg} border ${f.border} flex items-center justify-center mb-4`}>
                  <f.icon className={`w-6 h-6 ${f.color}`} />
                </div>
                <h3 className="font-display font-bold text-xl text-white mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────── */}
      <section className="py-24 px-6 bg-white/2">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-5xl font-black mb-4">
              Loved by <span className="gradient-text">innovators</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="glass-card"
              >
                <div className="flex mb-3">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-slate-300 text-sm leading-relaxed mb-6">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/30 border border-brand-500/40 flex items-center justify-center text-brand-300 font-bold text-sm">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-white text-sm">{t.name}</div>
                    <div className="text-slate-500 text-xs">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="glass-card border border-brand-500/20 glow-brand"
          >
            <div className="w-16 h-16 rounded-2xl bg-brand-500 mx-auto flex items-center justify-center mb-6 shadow-glow-lg">
              <Brain className="w-8 h-8 text-white" />
            </div>
            <h2 className="font-display text-5xl font-black mb-4">
              Ready to transform your <span className="gradient-text">workflow?</span>
            </h2>
            <p className="text-slate-400 mb-8">
              Join thousands of professionals using DocuMind AI to extract intelligence from their documents.
            </p>
            <Link to="/register" className="btn-primary text-base px-10 py-4">
              <Sparkles className="w-5 h-5" />
              Start Free Trial
              <ArrowRight className="w-5 h-5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────── */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold">DocuMind AI</span>
          </div>
          <p className="text-slate-600 text-sm">
            © 2025 DocuMind AI. All rights reserved. Built with ❤️ using OpenAI + FastAPI + React
          </p>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <a href="#" className="hover:text-white transition-colors">Privacy</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
