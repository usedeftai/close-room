import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { StopIcon, PaperPlaneRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ChatMessageList } from '@/components/chat/chat-message-list'
import { useSSEStream } from '@/hooks/useSSEStream'
import { queryKeys } from '@/constants/queryKeys'
import type { ChatMessage } from '@/api/chat/types'
import type { LLMProviderName } from '@/api/chat/types'
import type { ReconciliationSession, ReconciliationSessionEvent } from '@/api/reconSessions/types'

interface ReconciliationSessionThreadViewProps {
  session: ReconciliationSession
  chatHistory: ChatMessage[]
  forkContextEvent?: ReconciliationSessionEvent
  provider: LLMProviderName
}

export function ReconciliationSessionThreadView({
  session,
  chatHistory,
  forkContextEvent,
  provider,
}: ReconciliationSessionThreadViewProps) {
  const queryClient = useQueryClient()
  const stream = useSSEStream()
  const [draft, setDraft] = useState('')
  const [optimisticMessages, setOptimisticMessages] = useState<ChatMessage[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)

  const isStreaming = stream.status === 'connecting' || stream.status === 'streaming'
  const streamingText = stream.chunks.join('')

  // All messages to display: persisted history + optimistic additions
  const allMessages = [...chatHistory, ...optimisticMessages]

  // Auto-scroll to bottom as new content arrives
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [allMessages.length, streamingText])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = draft.trim()
    if (!content || isStreaming) return

    const userMsg: ChatMessage = { role: 'user', content }
    const allForRequest = [...chatHistory, ...optimisticMessages, userMsg]

    setDraft('')
    setOptimisticMessages((prev) => [...prev, userMsg])

    const finalText = await stream.start({
      messages: allForRequest,
      provider,
      reconSessionId: session.id,
    })

    if (finalText) {
      setOptimisticMessages((prev) => [
        ...prev,
        { role: 'assistant', content: finalText },
      ])
    }

    // Refresh the persisted events so the thread is consistent for future viewers
    queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.events(session.id) })
    // Reset optimistic additions now that persisted events are refreshed
    setOptimisticMessages([])
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-lg border">
      {/* Fork context callout */}
      {forkContextEvent && (
        <div className="border-b bg-blue-50 px-4 py-3 dark:bg-blue-950">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
            Forked from a previous session
          </p>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">
            {(forkContextEvent.payload.summary as string) ?? 'No summary available.'}
          </p>
        </div>
      )}

      {/* Chat thread */}
      <div className="flex flex-1 flex-col overflow-y-auto p-4">
        <ChatMessageList
          messages={allMessages}
          streamingText={isStreaming ? streamingText : ''}
        />
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      {stream.status === 'error' && stream.error && (
        <p className="border-t px-4 py-1 text-xs text-destructive">{stream.error.message}</p>
      )}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t px-4 py-3"
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about this account…"
          disabled={isStreaming}
          className="flex-1"
        />
        {isStreaming ? (
          <Button type="button" variant="outline" size="icon" onClick={stream.stop}>
            <StopIcon />
            <span className="sr-only">Stop</span>
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={!draft.trim()}>
            <PaperPlaneRightIcon />
            <span className="sr-only">Send</span>
          </Button>
        )}
      </form>
    </div>
  )
}
