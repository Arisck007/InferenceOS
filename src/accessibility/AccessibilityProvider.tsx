import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { applySettings } from './apply'
import { AccessibilityContext } from './context'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type AccessibilitySettings } from './settings'

/** Holds the accessibility settings, applies them to the page and saves them on this device. */
export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => loadSettings())

  useLayoutEffect(() => {
    applySettings(settings)
    saveSettings(settings)
  }, [settings])

  const update = useCallback((changes: Partial<AccessibilitySettings>) => {
    setSettings((current) => ({ ...current, ...changes }))
  }, [])

  const reset = useCallback(() => setSettings({ ...DEFAULT_SETTINGS }), [])

  const value = useMemo(() => ({ settings, update, reset }), [settings, update, reset])

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
}
