import { CircleAlert } from 'lucide-react'
import { EmptyState } from './EmptyState'

export function LoadProblem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={CircleAlert}
      message={message}
      action={
        <button type="button" onClick={onRetry} className="rounded-control border border-line px-4 py-2 font-semibold hover:bg-hover">
          Try again
        </button>
      }
    />
  )
}
