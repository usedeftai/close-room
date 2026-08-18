import { useCallback, useEffect, useRef, useState } from 'react'
import { ENV } from '@/constants/env'
import { API_ROUTES } from '@/constants/routes'
import { SSE_EVENTS } from '@/constants/sseEvents'
import { ApiError } from '@/api/errors'
import type { ChatStreamRequest } from '@/api/chat/types'

type SSEStatus = 'idle' | 'connecting' | 'streaming' | 'done' | 'error'

interface SSEStreamState {
  status: SSEStatus
  chunks: string[]
  error: ApiError | null
}

interface ParsedSSEEvent {
  event: string
  data: string
}

function parseSSEEvent(raw: string): ParsedSSEEvent {
  let event = 'message'
  const dataLines: string[] = []

  for (const line of raw.split('\n')) {
    if (line.startsWith('event:')) {
      event = line.slice('event:'.length).trim()
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice('data:'.length).trim())
    }
  }

  return { event, data: dataLines.join('\n') }
}

/**
 * Native EventSource can't send a POST body or (in all setups) forward cookies reliably,
 * and the chat endpoint needs both — so this streams via fetch + a manually-parsed
 * ReadableStream instead of EventSource.
 */
export function useSSEStream() {
  const [state, setState] = useState<SSEStreamState>({
    status: 'idle',
    chunks: [],
    error: null,
  })
  const abortRef = useRef<AbortController | null>(null)

  /** Resolves with the full accumulated text once the stream ends (empty string on error/abort). */
  const start = useCallback(async (payload: ChatStreamRequest): Promise<string> => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState({ status: 'connecting', chunks: [], error: null })

    let accumulated = ''

    try {
      const res = await fetch(`${ENV.API_BASE_URL}${API_ROUTES.chat.stream}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })

      if (!res.ok || !res.body) {
        throw new ApiError(res.status, 'STREAM_FAILED', res.statusText)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      setState((s) => ({ ...s, status: 'streaming' }))

      for (;;) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const frames = buffer.split('\n\n')
        buffer = frames.pop() ?? ''

        for (const raw of frames) {
          if (!raw.trim()) continue
          const parsed = parseSSEEvent(raw)

          if (parsed.event === SSE_EVENTS.TOKEN) {
            const text = (JSON.parse(parsed.data) as { text: string }).text
            accumulated += text
            setState((s) => ({ ...s, chunks: [...s.chunks, text] }))
          } else if (parsed.event === SSE_EVENTS.DONE) {
            setState((s) => ({ ...s, status: 'done' }))
          } else if (parsed.event === SSE_EVENTS.ERROR) {
            const message = (JSON.parse(parsed.data) as { message: string }).message
            setState((s) => ({ ...s, status: 'error', error: new ApiError(0, 'STREAM_ERROR', message) }))
            return ''
          }
        }
      }

      return accumulated
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return ''
      const apiError =
        err instanceof ApiError ? err : new ApiError(0, 'STREAM_ERROR', (err as Error).message)
      setState((s) => ({ ...s, status: 'error', error: apiError }))
      return ''
    }
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  // The one sanctioned useEffect: abort the in-flight stream on unmount. Not a fetch-and-cache
  // cycle React Query owns — this manages a long-lived, imperative connection with cleanup.
  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  return { ...state, start, stop }
}
