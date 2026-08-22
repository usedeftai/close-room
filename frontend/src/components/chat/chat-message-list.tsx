import { useEffect, useRef, useState, useCallback } from 'react'
import { ArrowDownIcon, BotIcon, UserIcon } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/api/chat/types'

export function ChatMessageList({
  messages,
  streamingText,
  className,
}: {
  messages: ChatMessage[]
  streamingText: string
  className?: string
}) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [showScrollBottom, setShowScrollBottom] = useState(false)
  const isAutoScrollingRef = useRef(true)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior })
  }, [])

  // Check scroll position to determine if we should auto-scroll or show button
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 80
    isAutoScrollingRef.current = isNearBottom
    setShowScrollBottom(!isNearBottom)
  }, [])

  // Auto scroll on new messages or streaming chunks if user was already at the bottom
  useEffect(() => {
    if (isAutoScrollingRef.current) {
      scrollToBottom('smooth')
    }
  }, [messages, streamingText, scrollToBottom])

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden min-h-0">
      <ScrollArea
        className={cn("flex-1 pr-3", className)}
        onScrollCapture={handleScroll}
      >
        <div ref={containerRef} className="flex flex-col gap-3.5 py-3">
          {messages.length === 0 && !streamingText && (
            <div className="flex flex-col items-center justify-center py-16 text-center text-xs text-muted-foreground gap-2">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-1">
                <BotIcon className="size-5" />
              </div>
              <p className="font-semibold text-foreground">Reconciliation AI Assistant</p>
              <p className="max-w-xs text-muted-foreground leading-relaxed">
                Ask questions about general ledger variances, journal entries, or active close procedures.
              </p>
            </div>
          )}

          {messages.map((message, index) => {
            const isUser = message.role === 'user'
            return (
              <div
                key={index}
                className={cn(
                  'flex items-start gap-2.5 max-w-[88%]',
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                )}
              >
                <div
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-semibold shadow-2xs',
                    isUser
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted border border-border/60 text-foreground'
                  )}
                >
                  {isUser ? <UserIcon className="size-3.5" /> : <BotIcon className="size-3.5 text-primary" />}
                </div>

                <div
                  className={cn(
                    'rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-2xs',
                    isUser
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border/60 text-foreground'
                  )}
                >
                  {message.content}
                </div>
              </div>
            )
          })}

          {streamingText && (
            <div className="flex items-start gap-2.5 max-w-[88%] mr-auto">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-muted border border-border/60 text-foreground shadow-2xs">
                <BotIcon className="size-3.5 text-primary animate-spin" />
              </div>
              <div className="rounded-2xl bg-card border border-border/60 px-4 py-2.5 text-sm text-foreground shadow-2xs animate-pulse">
                {streamingText}
              </div>
            </div>
          )}

          <div ref={bottomRef} className="h-1" />
        </div>
      </ScrollArea>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <div className="absolute bottom-2 right-4 z-20">
          <Button
            size="xs"
            variant="secondary"
            onClick={() => scrollToBottom('smooth')}
            className="rounded-full shadow-md gap-1.5 px-3 py-1 text-xs border border-border/60 bg-background/95 backdrop-blur-xs cursor-pointer hover:bg-muted"
          >
            <ArrowDownIcon className="size-3 text-primary animate-bounce" />
            <span>Latest</span>
          </Button>
        </div>
      )}
    </div>
  )
}
