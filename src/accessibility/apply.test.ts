import { describe, expect, it } from 'vitest'
import { applySettings, READABLE_FONT_HREF } from './apply'
import { DEFAULT_SETTINGS } from './settings'

const root = () => document.documentElement

describe('applySettings', () => {
  it('sets one data attribute per active setting', () => {
    applySettings({
      ...DEFAULT_SETTINGS,
      textSize: 2,
      lineSpacing: 3,
      readableFont: true,
      highContrast: true,
      highlightLinks: true,
      highlightHeadings: true,
      pauseAnimations: true,
    })
    expect(root().getAttribute('data-a11y-text-size')).toBe('2')
    expect(root().getAttribute('data-a11y-line-spacing')).toBe('3')
    expect(root().getAttribute('data-a11y-contrast')).toBe('high')
    for (const name of ['readable-font', 'highlight-links', 'highlight-headings', 'pause-animations']) {
      expect(root().hasAttribute(`data-a11y-${name}`)).toBe(true)
    }
  })

  it('removes every attribute and cursor variable when settings return to the defaults', () => {
    applySettings({ ...DEFAULT_SETTINGS, textSize: 1, highContrast: true, largeCursor: true })
    applySettings(DEFAULT_SETTINGS)
    expect([...root().attributes].filter(({ name }) => name.startsWith('data-a11y'))).toEqual([])
    expect(root().style.getPropertyValue('--a11y-cursor')).toBe('')
    expect(root().style.getPropertyValue('--a11y-cursor-pointer')).toBe('')
  })

  it.each([
    [true, false, 'large'],
    [false, true, 'black'],
    [true, true, 'large-black'],
  ])('large %s, black %s sets the %s cursor', (largeCursor, blackCursor, name) => {
    applySettings({ ...DEFAULT_SETTINGS, largeCursor, blackCursor })
    expect(root().getAttribute('data-a11y-cursor')).toBe(name)
    expect(root().style.getPropertyValue('--a11y-cursor')).toMatch(/^url\("data:image\/svg\+xml,/)
    expect(root().style.getPropertyValue('--a11y-cursor-pointer')).toMatch(/^url\("data:image\/svg\+xml,/)
  })

  it('loads the readable font stylesheet once, only when it is needed', () => {
    applySettings(DEFAULT_SETTINGS)
    expect(document.head.querySelectorAll('link')).toHaveLength(0)
    applySettings({ ...DEFAULT_SETTINGS, readableFont: true })
    applySettings({ ...DEFAULT_SETTINGS, readableFont: true, highContrast: true })
    const links = document.head.querySelectorAll('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAttribute('href', READABLE_FONT_HREF)
  })
})
