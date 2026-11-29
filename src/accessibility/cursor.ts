export interface CursorStyle {
  size: number
  fill: string
  outline: string
}

const ARROW = 'M3 2v17l4.5-4.2 2.9 6.7 2.9-1.2-2.8-6.6h6.3z'
const HAND =
  'M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82z'
const KNUCKLES = 'M10 9v3.5M14 10v2.5M18 11v2'

function toCssUrl(svg: string, hotspotX: number, hotspotY: number): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hotspotX} ${hotspotY}`
}

function scale(size: number, value: number): number {
  return Math.round((size / 24) * value)
}

/** Arrow cursor as a CSS cursor value, with its hotspot on the arrow tip. */
export function arrowCursor({ size, fill, outline }: CursorStyle): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${ARROW}" fill="${fill}" stroke="${outline}" stroke-width="1.5" stroke-linejoin="round"/></svg>`
  return toCssUrl(svg, scale(size, 3), scale(size, 2))
}

/** Pointing-hand cursor for links and buttons, with its hotspot on the fingertip. */
export function pointerCursor({ size, fill, outline }: CursorStyle): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${HAND}" fill="${fill}" stroke="${outline}" stroke-width="1.5" stroke-linejoin="round"/><path d="${KNUCKLES}" stroke="${outline}" stroke-width="1.2" stroke-linecap="round"/></svg>`
  return toCssUrl(svg, scale(size, 8), scale(size, 2))
}

/** Cursor style for the chosen options, or null for the browser's own cursor. */
export function cursorStyle(large: boolean, black: boolean): CursorStyle | null {
  if (!large && !black) return null
  return {
    size: large ? 48 : 32,
    fill: black ? '#000000' : '#FFFFFF',
    outline: black ? '#FFFFFF' : '#000000',
  }
}
