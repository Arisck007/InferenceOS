import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth/context'

/** Who is signed in, with a way out. The space below keeps it clear of the accessibility button. */
export function AccountMenu() {
  const { email, signOut } = useAuth()
  const [problem, setProblem] = useState<string | null>(null)

  return (
    <div className="mt-auto border-t border-line pb-20 pt-4">
      {email && (
        <p title={email} className="truncate px-3 text-xs text-secondary">
          {email}
        </p>
      )}
      <button
        type="button"
        onClick={async () => setProblem(await signOut())}
        className="mt-1 flex w-full items-center gap-3 rounded-control px-3 py-2 text-left hover:bg-hover"
      >
        <LogOut size={18} aria-hidden />
        Sign out
      </button>
      {problem && (
        <p role="alert" className="px-3 pt-1 text-xs text-loss">
          {problem}
        </p>
      )}
    </div>
  )
}
