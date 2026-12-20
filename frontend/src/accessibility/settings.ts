export interface AccessibilitySettings {
  textSize: number
  lineSpacing: number
  readableFont: boolean
  highContrast: boolean
  highlightLinks: boolean
  highlightHeadings: boolean
  largeCursor: boolean
  blackCursor: boolean
  pauseAnimations: boolean
}

export type ToggleSetting = {
  [K in keyof AccessibilitySettings]: AccessibilitySettings[K] extends boolean ? K : never
}[keyof AccessibilitySettings]

export type LevelSetting = 'textSize' | 'lineSpacing'

/** Labels for each step of the level settings; index 0 is the default. */
export const LEVELS: Record<LevelSetting, readonly string[]> = {
  textSize: ['100%', '115%', '130%', '150%'],
  lineSpacing: ['Default', '1.5', '1.8', '2.1'],
}

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  textSize: 0,
  lineSpacing: 0,
  readableFont: false,
  highContrast: false,
  highlightLinks: false,
  highlightHeadings: false,
  largeCursor: false,
  blackCursor: false,
  pauseAnimations: false,
}

export const STORAGE_KEY = 'inferenceos.accessibility'

function isLevel(value: unknown, setting: LevelSetting): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < LEVELS[setting].length
}

/** Reads stored settings, keeping only valid values and using defaults for the rest. */
export function parseSettings(raw: unknown): AccessibilitySettings {
  const settings = { ...DEFAULT_SETTINGS }
  if (typeof raw !== 'object' || raw === null) return settings
  const stored = raw as Record<string, unknown>

  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AccessibilitySettings)[]) {
    const value = stored[key]
    if (key === 'textSize' || key === 'lineSpacing') {
      if (isLevel(value, key)) settings[key] = value
    } else if (typeof value === 'boolean') {
      settings[key] = value
    }
  }
  return settings
}

export function loadSettings(storage: Storage | undefined = globalThis.localStorage): AccessibilitySettings {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    return text ? parseSettings(JSON.parse(text)) : { ...DEFAULT_SETTINGS }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(
  settings: AccessibilitySettings,
  storage: Storage | undefined = globalThis.localStorage,
): void {
  try {
    if (countActive(settings) === 0) storage?.removeItem(STORAGE_KEY)
    else storage?.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Storage can be unavailable, for example in private browsing; settings then last for the visit.
  }
}

/** Number of settings that differ from the default. */
export function countActive(settings: AccessibilitySettings): number {
  return (Object.keys(DEFAULT_SETTINGS) as (keyof AccessibilitySettings)[]).filter(
    (key) => settings[key] !== DEFAULT_SETTINGS[key],
  ).length
}
