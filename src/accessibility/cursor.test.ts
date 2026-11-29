import { describe, expect, it } from 'vitest'
import { arrowCursor, cursorStyle, pointerCursor } from './cursor'

function decode(cursor: string) {
  const match = cursor.match(/^url\("data:image\/svg\+xml,(.+)"\) (\d+) (\d+)$/)
  if (!match) throw new Error(`Not a cursor value: ${cursor}`)
  return { svg: decodeURIComponent(match[1]!), x: Number(match[2]), y: Number(match[3]) }
}

describe('cursorStyle', () => {
  it('uses the browser cursor when neither option is on', () => {
    expect(cursorStyle(false, false)).toBeNull()
  })

  it.each([
    [true, false, { size: 48, fill: '#FFFFFF', outline: '#000000' }],
    [false, true, { size: 32, fill: '#000000', outline: '#FFFFFF' }],
    [true, true, { size: 48, fill: '#000000', outline: '#FFFFFF' }],
  ])('large %s, black %s', (large, black, expected) => {
    expect(cursorStyle(large, black)).toEqual(expected)
  })
})

describe('cursor images', () => {
  it('scales the arrow and keeps its hotspot on the tip', () => {
    // The tip is at (3, 2) in a 24-unit grid: 48 / 24 × 3 = 6 and 48 / 24 × 2 = 4.
    const arrow = decode(arrowCursor({ size: 48, fill: '#000000', outline: '#FFFFFF' }))
    expect(arrow.svg).toContain('width="48"')
    expect(arrow.svg).toContain('fill="#000000"')
    expect(arrow).toMatchObject({ x: 6, y: 4 })
  })

  it('keeps the hand hotspot on the fingertip', () => {
    // The fingertip is at (8, 2): 32 / 24 × 8 = 10.67, rounded to 11; 32 / 24 × 2 = 2.67, rounded to 3.
    const hand = decode(pointerCursor({ size: 32, fill: '#FFFFFF', outline: '#000000' }))
    expect(hand.svg).toContain('width="32"')
    expect(hand).toMatchObject({ x: 11, y: 3 })
  })
})
