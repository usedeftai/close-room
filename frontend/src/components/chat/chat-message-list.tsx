import type { ChatMessage } from '@/api/chat/types'

export function ChatMessageList({
  messages,
  streamingText,
}: {
  messages: ChatMessage[]
  streamingText: string
}) {
  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-1 py-2">
      {messages.map((message, index) => (
        <div
          key={index}
          className={
            message.role === 'user'
              ? 'ml-auto max-w-[85%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground'
              : 'mr-auto max-w-[85%] rounded-lg bg-muted px-3 py-2 text-sm'
          }
        >
          {message.content}
        </div>
      ))}
      {streamingText && (
        <div className="mr-auto max-w-[85%] rounded-lg bg-muted px-3 py-2 text-sm">
          {streamingText}
        </div>
      )}
    </div>
  )
}
