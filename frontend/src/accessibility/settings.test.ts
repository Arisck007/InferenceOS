import { describe, expect, it } from 'vitest'
import { countActive, DEFAULT_SETTINGS, loadSettings, parseSettings, saveSettings, STORAGE_KEY } from './settings'

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

describe('parseSettings', () => {
  it('keeps valid values', () => {
    expect(parseSettings({ textSize: 3, lineSpacing: 2, highContrast: true, blackCursor: true })).toEqual({
      ...DEFAULT_SETTINGS,
      textSize: 3,
      lineSpacing: 2,
      highContrast: true,
      blackCursor: true,
    })
  })

  it.each([
    ['a level above the range', { textSize: 4 }],
    ['a negative level', { lineSpacing: -1 }],
    ['a fractional level', { textSize: 1.5 }],
    ['a text level', { textSize: '2' }],
    ['a non-boolean switch', { highContrast: 'yes' }],
  ])('falls back to the default for %s', (_, raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS)
  })

  it('ignores unknown keys and non-object input', () => {
    expect(parseSettings({ zoom: 5 })).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('large')).toEqual(DEFAULT_SETTINGS)
  })
})

describe('storage', () => {
  it('saves changed settings and loads them back', () => {
    const storage = memoryStorage()
    const settings = { ...DEFAULT_SETTINGS, textSize: 2, pauseAnimations: true }
    saveSettings(settings, storage)
    expect(loadSettings(storage)).toEqual(settings)
  })

  it('removes the stored entry when every setting is back to its default', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{"textSize":1}' })
    saveSettings({ ...DEFAULT_SETTINGS }, storage)
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
  })

  it('uses the defaults when the stored value is not valid JSON', () => {
    expect(loadSettings(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toEqual(DEFAULT_SETTINGS)
  })

  it('keeps working when storage is unavailable', () => {
    const blocked = memoryStorage()
    blocked.getItem = () => {
      throw new Error('blocked')
    }
    blocked.setItem = () => {
      throw new Error('blocked')
    }
    expect(loadSettings(blocked)).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings({ ...DEFAULT_SETTINGS, highContrast: true }, blocked)).not.toThrow()
  })
})

describe('countActive', () => {
  it('counts each setting that differs from its default', () => {
    expect(countActive(DEFAULT_SETTINGS)).toBe(0)
    expect(countActive({ ...DEFAULT_SETTINGS, textSize: 2, lineSpacing: 1, largeCursor: true })).toBe(3)
  })
})
