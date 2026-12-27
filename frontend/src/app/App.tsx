import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { AccessibilityProvider } from '../accessibility/AccessibilityProvider'
import { AuthProvider } from '../auth/AuthProvider'
import type { AuthClient } from '../auth/context'
import { RequireStatus } from '../auth/RequireStatus'
import { AppLayout } from '../components/AppLayout'
import { AuthLayout } from '../components/AuthLayout'
import { ScopeProvider } from './ScopeProvider'

const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const PortfolioPage = lazy(() => import('../pages/PortfolioPage'))
const TransactionsPage = lazy(() => import('../pages/TransactionsPage'))
const ScenarioBookPage = lazy(() => import('../pages/ScenarioBookPage'))
const OrdersPage = lazy(() => import('../pages/OrdersPage'))
const ScannerPage = lazy(() => import('../pages/ScannerPage'))
const SettingsPage = lazy(() => import('../pages/SettingsPage'))
const SignInPage = lazy(() => import('../pages/SignInPage'))
const CreateAccountPage = lazy(() => import('../pages/CreateAccountPage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))

export function App({ authClient }: { authClient: AuthClient }) {
  return (
    <AccessibilityProvider>
      <AuthProvider client={authClient}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route element={<RequireStatus status="signed-out" />}>
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/create-account" element={<CreateAccountPage />} />
            </Route>
          </Route>
          <Route element={<RequireStatus status="signed-in" />}>
            <Route element={<SignedInApp />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/portfolio" element={<PortfolioPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/scenario-book" element={<ScenarioBookPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/scanner" element={<ScannerPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </AccessibilityProvider>
  )
}

/** The user's data, portfolio and currency live here, so signing out clears them. */
function SignedInApp() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 2 * 60_000 } } }))
  return (
    <QueryClientProvider client={queryClient}>
      <ScopeProvider>
        <AppLayout />
      </ScopeProvider>
    </QueryClientProvider>
  )
}
