import React, { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileText, Mic, Video, X, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import { filesAPI } from '../../api/client'
import { formatFileSize } from '../../lib/utils'

const ACCEPTED_TYPES = {
  'application/pdf': ['.pdf'],
  'audio/mpeg': ['.mp3'],
  'audio/wav': ['.wav'],
  'video/mp4': ['.mp4'],
  'video/webm': ['.webm'],
  'video/quicktime': ['.mov'],
}

const fileTypeInfo = {
  'application/pdf': { icon: FileText, color: 'text-red-400', label: 'PDF' },
  'audio/mpeg': { icon: Mic, color: 'text-purple-400', label: 'MP3' },
  'audio/wav': { icon: Mic, color: 'text-purple-400', label: 'WAV' },
  'video/mp4': { icon: Video, color: 'text-blue-400', label: 'MP4' },
  'video/webm': { icon: Video, color: 'text-blue-400', label: 'WEBM' },
  'video/quicktime': { icon: Video, color: 'text-blue-400', label: 'MOV' },
}

function FileUploadItem({ file, onRemove }) {
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('pending') // pending|uploading|done|error
  const [error, setError] = useState('')
  const info = fileTypeInfo[file.type] || { icon: FileText, color: 'text-slate-400', label: 'FILE' }

  const handleUpload = async () => {
    setStatus('uploading')
    try {
      const form = new FormData()
      form.append('file', file)
      await filesAPI.upload(form, setProgress)
      setStatus('done')
    } catch (err) {
      setStatus('error')
      setError(err.response?.data?.detail || 'Upload failed')
    }
  }

  React.useEffect(() => {
    handleUpload()
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="glass p-4 flex items-center gap-4"
    >
      <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center flex-shrink-0`}>
        <info.icon className={`w-5 h-5 ${info.color}`} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-medium text-white truncate">{file.name}</p>
          <span className="text-xs text-slate-500 ml-2">{formatFileSize(file.size)}</span>
        </div>

        {status === 'uploading' && (
          <div>
            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full progress-bar rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">{progress}% uploaded</p>
          </div>
        )}

        {status === 'done' && (
          <p className="text-xs text-emerald-400 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Uploaded — Processing with AI...
          </p>
        )}

        {status === 'error' && (
          <p className="text-xs text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> {error}
          </p>
        )}
      </div>

      {status !== 'uploading' && (
        <button onClick={() => onRemove(file)} className="btn-icon text-slate-600 hover:text-red-400">
          <X className="w-4 h-4" />
        </button>
      )}

      {status === 'uploading' && (
        <Loader className="w-4 h-4 text-brand-400 animate-spin flex-shrink-0" />
      )}
    </motion.div>
  )
}

export default function DropZone({ onUploaded }) {
  const [files, setFiles] = useState([])

  const onDrop = useCallback((accepted) => {
    setFiles(prev => [...prev, ...accepted])
    if (onUploaded) setTimeout(onUploaded, 3000)
  }, [onUploaded])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_TYPES,
    maxSize: 100 * 1024 * 1024,
  })

  const removeFile = (file) => {
    setFiles(prev => prev.filter(f => f !== file))
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`relative glass border-2 border-dashed border-white/15 rounded-2xl p-12
          text-center cursor-pointer transition-all duration-300
          hover:border-brand-400/40 hover:bg-brand-500/5
          ${isDragActive ? 'dropzone-active' : ''}`}
      >
        <input {...getInputProps()} id="file-upload-input" />

        <motion.div
          animate={{ y: isDragActive ? -8 : 0 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center mx-auto mb-4">
            <Upload className="w-8 h-8 text-brand-400" />
          </div>

          <h3 className="font-display text-xl font-bold text-white mb-2">
            {isDragActive ? 'Drop your files here' : 'Upload your files'}
          </h3>
          <p className="text-slate-500 text-sm mb-6">
            Drag & drop or click to browse · PDF, MP3, WAV, MP4, WebM, MOV
          </p>

          <div className="flex items-center justify-center gap-6">
            {[
              { icon: FileText, color: 'text-red-400', label: 'PDF' },
              { icon: Mic, color: 'text-purple-400', label: 'Audio' },
              { icon: Video, color: 'text-blue-400', label: 'Video' },
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                  <item.icon className={`w-5 h-5 ${item.color}`} />
                </div>
                <span className="text-xs text-slate-500">{item.label}</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-600 mt-4">Max 100MB per file</p>
        </motion.div>
      </div>

      <AnimatePresence>
        {files.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-400">Uploading {files.length} file(s)</p>
            {files.map((file, i) => (
              <FileUploadItem key={`${file.name}-${i}`} file={file} onRemove={removeFile} />
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
