import { useState, useCallback } from 'react'
import { filesAPI } from '../api/client'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

/**
 * useFileUpload — manages multi-file upload with per-file progress tracking
 */
export function useFileUpload() {
  const queryClient = useQueryClient()
  const [uploads, setUploads] = useState([]) // { id, file, progress, status, error }
  const [isDragging, setIsDragging] = useState(false)

  const addFiles = useCallback((files) => {
    const newUploads = files.map((file) => ({
      id: `${file.name}-${Date.now()}`,
      file,
      progress: 0,
      status: 'pending', // pending | uploading | processing | done | error
      error: null,
      fileId: null,
    }))
    setUploads((prev) => [...prev, ...newUploads])
    return newUploads
  }, [])

  const uploadFile = useCallback(
    async (uploadItem) => {
      setUploads((prev) =>
        prev.map((u) =>
          u.id === uploadItem.id ? { ...u, status: 'uploading', progress: 0 } : u
        )
      )

      try {
        const response = await filesAPI.upload(uploadItem.file, (pct) => {
          setUploads((prev) =>
            prev.map((u) =>
              u.id === uploadItem.id ? { ...u, progress: pct } : u
            )
          )
        })

        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadItem.id
              ? { ...u, status: 'processing', progress: 100, fileId: response.data.file_id }
              : u
          )
        )

        // Poll until processing is done
        const pollStatus = async (fileId, attempts = 0) => {
          if (attempts > 30) return
          try {
            const statusRes = await filesAPI.getStatus(fileId)
            const status = statusRes.data.status
            if (status === 'ready') {
              setUploads((prev) =>
                prev.map((u) =>
                  u.id === uploadItem.id ? { ...u, status: 'done' } : u
                )
              )
              queryClient.invalidateQueries({ queryKey: ['files'] })
              toast.success(`"${uploadItem.file.name}" processed successfully!`)
            } else if (status === 'error') {
              setUploads((prev) =>
                prev.map((u) =>
                  u.id === uploadItem.id
                    ? { ...u, status: 'error', error: 'Processing failed' }
                    : u
                )
              )
              toast.error(`Processing failed for "${uploadItem.file.name}"`)
            } else {
              setTimeout(() => pollStatus(fileId, attempts + 1), 3000)
            }
          } catch {
            setTimeout(() => pollStatus(fileId, attempts + 1), 3000)
          }
        }

        pollStatus(response.data.file_id)
      } catch (err) {
        const message = err?.response?.data?.detail || 'Upload failed'
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadItem.id
              ? { ...u, status: 'error', error: message }
              : u
          )
        )
        toast.error(`Upload failed: ${message}`)
      }
    },
    [queryClient]
  )

  const uploadAll = useCallback(
    async (files) => {
      const newUploads = addFiles(files)
      await Promise.allSettled(newUploads.map(uploadFile))
    },
    [addFiles, uploadFile]
  )

  const removeUpload = useCallback((id) => {
    setUploads((prev) => prev.filter((u) => u.id !== id))
  }, [])

  const clearCompleted = useCallback(() => {
    setUploads((prev) => prev.filter((u) => u.status !== 'done'))
  }, [])

  return {
    uploads,
    isDragging,
    setIsDragging,
    uploadAll,
    uploadFile,
    addFiles,
    removeUpload,
    clearCompleted,
  }
}
