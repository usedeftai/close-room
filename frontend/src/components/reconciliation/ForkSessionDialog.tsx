import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GitFork } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { buildReconciliationSessionPath } from '@/constants/routes'
import { useForkSessionMutation } from '@/queries/reconSessions'

interface ForkSessionDialogProps {
  sessionId: string
}

export function ForkSessionDialog({ sessionId }: ForkSessionDialogProps) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const forkMutation = useForkSessionMutation()

  const handleFork = () => {
    forkMutation.mutate(sessionId, {
      onSuccess: (newSession) => {
        setOpen(false)
        navigate(buildReconciliationSessionPath(newSession.id))
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" className="w-full gap-2" />}>
        <GitFork className="size-4" />
        Fork Session
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Fork this session?</DialogTitle>
          <DialogDescription>
            A new session will be created with the same agent. An AI-generated summary of
            this session's findings will be injected as context at the top of the forked
            session — this may take a few seconds.
          </DialogDescription>
        </DialogHeader>

        {forkMutation.isPending && (
          <p className="text-sm text-muted-foreground">
            Generating summary and creating fork… please wait.
          </p>
        )}
        {forkMutation.isError && (
          <p className="text-sm text-destructive">Fork failed. Please try again.</p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleFork} disabled={forkMutation.isPending}>
            {forkMutation.isPending ? 'Forking…' : 'Create Fork'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
