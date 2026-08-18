import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ENV } from '@/constants/env'
import { queryKeys } from '@/constants/queryKeys'

/** presenceMap: session_id → array of user_ids currently active in that session */
export type PresenceMap = Record<string, string[]>

interface UsePresenceSocketReturn {
  presenceMap: PresenceMap
  isConnected: boolean
  joinSession: (sessionId: string) => void
  leaveSession: () => void
}

/**
 * Manages a WebSocket connection to /ws/presence.
 * On session_updated events it invalidates the reconSessions React Query cache.
 * On presence_snapshot / presence_updated it updates local presence state.
 */
export function usePresenceSocket(): UsePresenceSocketReturn {
  const queryClient = useQueryClient()
  const wsRef = useRef<WebSocket | null>(null)
  const [presenceMap, setPresenceMap] = useState<PresenceMap>({})
  const [isConnected, setIsConnected] = useState(false)

  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  const joinSession = useCallback(
    (sessionId: string) => send({ type: 'join_session', session_id: sessionId }),
    [send],
  )

  const leaveSession = useCallback(() => send({ type: 'leave_session' }), [send])

  useEffect(() => {
    // Derive WebSocket URL from the HTTP API base URL
    const wsBase = ENV.API_BASE_URL.replace(/^http/, 'ws')
    const ws = new WebSocket(`${wsBase}/ws/presence`)
    wsRef.current = ws

    ws.onopen = () => setIsConnected(true)
    ws.onclose = () => setIsConnected(false)

    ws.onmessage = (event) => {
      try {
        const frame = JSON.parse(event.data as string) as {
          type: string
          payload: unknown
        }

        if (frame.type === 'presence_snapshot' || frame.type === 'presence_updated') {
          setPresenceMap(frame.payload as PresenceMap)
        } else if (frame.type === 'session_updated') {
          // Invalidate the live board and individual session caches
          queryClient.invalidateQueries({ queryKey: queryKeys.reconSessions.list() })
          // If the payload includes a session_id, also invalidate that specific session
          const payload = frame.payload as Record<string, string>
          if (payload.session_id) {
            queryClient.invalidateQueries({
              queryKey: queryKeys.reconSessions.get(payload.session_id),
            })
          }
        }
      } catch {
        // Ignore malformed frames
      }
    }

    return () => {
      ws.close()
    }
  }, [queryClient])

  return { presenceMap, isConnected, joinSession, leaveSession }
}
