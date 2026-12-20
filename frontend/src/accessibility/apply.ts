import { arrowCursor, cursorStyle, pointerCursor } from './cursor'
import type { AccessibilitySettings } from './settings'

export const READABLE_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&display=swap'
const READABLE_FONT_ID = 'a11y-readable-font'

function setFlag(root: HTMLElement, name: string, value: string | null): void {
  if (value === null) root.removeAttribute(name)
  else root.setAttribute(name, value)
}

function ensureReadableFont(doc: Document): void {
  if (doc.getElementById(READABLE_FONT_ID)) return
  const link = doc.createElement('link')
  link.id = READABLE_FONT_ID
  link.rel = 'stylesheet'
  link.href = READABLE_FONT_HREF
  doc.head.appendChild(link)
}

/** Applies the settings to the page through data attributes and CSS variables on <html>. */
export function applySettings(settings: AccessibilitySettings, doc: Document = document): void {
  const root = doc.documentElement

  setFlag(root, 'data-a11y-text-size', settings.textSize > 0 ? String(settings.textSize) : null)
  setFlag(root, 'data-a11y-line-spacing', settings.lineSpacing > 0 ? String(settings.lineSpacing) : null)
  setFlag(root, 'data-a11y-readable-font', settings.readableFont ? '' : null)
  setFlag(root, 'data-a11y-contrast', settings.highContrast ? 'high' : null)
  setFlag(root, 'data-a11y-highlight-links', settings.highlightLinks ? '' : null)
  setFlag(root, 'data-a11y-highlight-headings', settings.highlightHeadings ? '' : null)
  setFlag(root, 'data-a11y-pause-animations', settings.pauseAnimations ? '' : null)

  const cursor = cursorStyle(settings.largeCursor, settings.blackCursor)
  if (cursor) {
    setFlag(root, 'data-a11y-cursor', [settings.largeCursor && 'large', settings.blackCursor && 'black'].filter(Boolean).join('-'))
    root.style.setProperty('--a11y-cursor', arrowCursor(cursor))
    root.style.setProperty('--a11y-cursor-pointer', pointerCursor(cursor))
  } else {
    setFlag(root, 'data-a11y-cursor', null)
    root.style.removeProperty('--a11y-cursor')
    root.style.removeProperty('--a11y-cursor-pointer')
  }

  if (settings.readableFont) ensureReadableFont(doc)
}
