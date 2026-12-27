import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { AccessibilityMenu } from './AccessibilityMenu'
import { PageSkeleton } from './PageSkeleton'

/** A centered card for the pages used before signing in. */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <AccessibilityMenu />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <p className="font-heading text-2xl font-semibold">InferenceOS</p>
        <p className="mb-8 mt-1 text-secondary">From data to decisions</p>
        <div className="w-full max-w-md rounded-card border border-line bg-card p-6 sm:p-8">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <footer className="border-t border-line px-8 py-4 text-center text-xs text-secondary">
        InferenceOS is a planning and tracking tool, not investment advice.
      </footer>
    </div>
  )
}
