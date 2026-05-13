import { useState, useRef, useCallback } from 'react'
import { chatAPI } from '../api/client'
import toast from 'react-hot-toast'

/**
 * useChat — manages streaming SSE chat state for a given file
 */
export function useChat(fileId) {
  const [messages, setMessages] = useState([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [conversationId, setConversationId] = useState(null)
  const abortRef = useRef(null)

  /** Send a message and stream the AI response */
  const sendMessage = useCallback(
    async (userMessage) => {
      if (!userMessage.trim() || isStreaming) return

      // Add user message immediately
      const userMsg = {
        id: Date.now(),
        role: 'user',
        content: userMessage,
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, userMsg])
      setIsStreaming(true)

      // Placeholder for AI response
      const aiMsgId = Date.now() + 1
      const aiMsg = {
        id: aiMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString(),
        isStreaming: true,
      }
      setMessages((prev) => [...prev, aiMsg])

      try {
        let fullContent = ''

        await chatAPI.stream(
          { message: userMessage, file_id: fileId, conversation_id: conversationId },
          (chunk) => {
            if (chunk.type === 'content') {
              fullContent += chunk.content
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId ? { ...m, content: fullContent } : m
                )
              )
            } else if (chunk.type === 'conversation_id') {
              setConversationId(chunk.conversation_id)
            }
          },
          (error) => {
            toast.error('Chat error: ' + (error?.message || 'Unknown error'))
            setMessages((prev) =>
              prev.map((m) =>
                m.id === aiMsgId
                  ? {
                      ...m,
                      content: 'Sorry, an error occurred. Please try again.',
                      isStreaming: false,
                      isError: true,
                    }
                  : m
              )
            )
          }
        )

        // Mark streaming done
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId ? { ...m, isStreaming: false } : m
          )
        )
      } catch (err) {
        console.error('Chat error:', err)
      } finally {
        setIsStreaming(false)
      }
    },
    [fileId, conversationId, isStreaming]
  )

  const clearMessages = useCallback(() => {
    setMessages([])
    setConversationId(null)
  }, [])

  return {
    messages,
    isStreaming,
    conversationId,
    sendMessage,
    clearMessages,
  }
}
