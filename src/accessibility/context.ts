import { createContext, useContext } from 'react'
import type { AccessibilitySettings } from './settings'

export interface AccessibilityContextValue {
  settings: AccessibilitySettings
  update: (changes: Partial<AccessibilitySettings>) => void
  reset: () => void
}

export const AccessibilityContext = createContext<AccessibilityContextValue | null>(null)

export function useAccessibility(): AccessibilityContextValue {
  const value = useContext(AccessibilityContext)
  if (!value) throw new Error('useAccessibility must be used inside AccessibilityProvider')
  return value
}
