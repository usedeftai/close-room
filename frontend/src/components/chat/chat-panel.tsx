import { useState } from 'react'
import { ChatCircleIcon, StopIcon, PaperPlaneRightIcon } from '@phosphor-icons/react'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import type { ChatMessage } from '@/api/chat/types'
import { useSSEStream } from '@/hooks/useSSEStream'
import { ChatMessageList } from './chat-message-list'

const DEFAULT_PROVIDER = 'anthropic'

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const stream = useSSEStream()

  const streamingText = stream.chunks.join('')
  const isStreaming = stream.status === 'connecting' || stream.status === 'streaming'

  const handleSend = async (event: React.FormEvent) => {
    event.preventDefault()
    const content = draft.trim()
    if (!content || isStreaming) return

    const nextMessages = [...messages, { role: 'user' as const, content }]
    setMessages(nextMessages)
    setDraft('')

    const finalText = await stream.start({ messages: nextMessages, provider: DEFAULT_PROVIDER })
    if (finalText) {
      setMessages((prev) => [...prev, { role: 'assistant', content: finalText }])
    }
  }

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
          />
        }
      >
        <ChatCircleIcon className="size-5" />
        <span className="sr-only">Open reconciliation assistant</span>
      </SheetTrigger>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex w-full flex-col sm:max-w-md h-full rounded-none sm:rounded-l-3xl border-l border-border bg-card shadow-2xl p-6"
      >
        <SheetHeader className="p-0 pb-4 border-b border-border/60 flex flex-row items-start justify-between">
          <div className="flex flex-col gap-1 text-left">
            <SheetTitle className="text-lg font-bold tracking-tight">Reconciliation Assistant</SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Ask about an account, variance, or reconciliation step.
            </SheetDescription>
          </div>
          <SheetClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="size-8 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
              />
            }
          >
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetClose>
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-hidden min-h-0 py-2">
          <ChatMessageList messages={messages} streamingText={isStreaming ? streamingText : ''} />
        </div>

        {stream.status === 'error' && stream.error && (
          <p className="px-1 text-xs text-destructive">{stream.error.message}</p>
        )}

        <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-border/60 pt-4 mt-auto">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask a question…"
            disabled={isStreaming}
            className="h-10 rounded-xl"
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
      </SheetContent>
    </Sheet>
  )
}
