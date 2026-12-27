import { Navigate, Outlet } from 'react-router-dom'
import { PageSkeleton } from '../components/PageSkeleton'
import { useAuth } from './context'

/** Shows its pages only to signed-in, or only to signed-out, visitors. */
export function RequireStatus({ status: required }: { status: 'signed-in' | 'signed-out' }) {
  const { status } = useAuth()
  if (status === 'loading') return <PageSkeleton />
  if (status === required) return <Outlet />
  return <Navigate to={required === 'signed-in' ? '/sign-in' : '/'} replace />
}
