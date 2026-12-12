import { afterEach, describe, it, expect } from 'vitest'
import {
  cardLayout, cardFieldAt, countLines, entityHeight, estimateLines, setLineCounter,
  BODY_FONT, CARD_INNER_WIDTH, CARD_MIN_HEIGHT, CARD_PADDING, CARD_WIDTH, TITLE_FONT, TITLE_WIDTH, DETAILS_BUTTON,
} from './cardLayout'

afterEach(() => setLineCounter(null))

describe('estimateLines', () => {
  it('counts one line for short text and wraps on words', () => {
    expect(estimateLines('hello', 20)).toBe(1)
    expect(estimateLines('one two three four five', 10)).toBe(3) // "one two" / "three four" / "five"
  })
  it('respects explicit newlines and wraps very long words', () => {
    expect(estimateLines('a\nb\nc', 20)).toBe(3)
    expect(estimateLines('x'.repeat(45), 20)).toBe(3)
  })
})

describe('cardLayout', () => {
  it('a bare sticky is title only at the minimum height', () => {
    const l = cardLayout({ title: 'Buy milk' })
    expect(l.width).toBe(CARD_WIDTH)
    expect(l.height).toBe(CARD_MIN_HEIGHT)
    expect(l.title.lines).toBe(1)
    expect(l.description).toBeNull()
  })

  it('shows a description below the title', () => {
    const l = cardLayout({ title: 'T', description: 'Some detail' })
    expect(l.description).not.toBeNull()
    expect(l.description!.y).toBeGreaterThan(l.title.y + l.title.height)
    expect(l.height).toBe(CARD_MIN_HEIGHT)
  })

  it('a whitespace-only description is not shown unless forced (inline editing)', () => {
    expect(cardLayout({ title: 'T', description: '  \n ' }).description).toBeNull()
    const forced = cardLayout({ title: 'T', description: '' }, { forceDescription: true })
    expect(forced.description!.lines).toBe(1)
  })

  it('never truncates: height grows with every line of text', () => {
    const l = cardLayout({ title: 'word '.repeat(80), description: 'word '.repeat(200) })
    expect(l.title.lines).toBeGreaterThan(3)
    expect(l.description!.lines).toBeGreaterThan(4)
    const contentBottom = l.description!.y + l.description!.height + CARD_PADDING
    expect(l.height).toBe(Math.ceil(contentBottom))
    expect(l.height).toBeGreaterThan(CARD_MIN_HEIGHT)
  })

  it('counts explicit newlines, including a trailing one', () => {
    const a = cardLayout({ title: 'T', description: 'a\nb' })
    const b = cardLayout({ title: 'T', description: 'a\nb\n' })
    expect(a.description!.lines).toBe(2)
    expect(b.description!.lines).toBe(3)
  })

  it('the title wraps short of the details button', () => {
    expect(TITLE_WIDTH).toBeLessThan(CARD_INNER_WIDTH)
    expect(CARD_PADDING + TITLE_WIDTH).toBeLessThan(CARD_WIDTH - DETAILS_BUTTON.inset - DETAILS_BUTTON.size)
    expect(cardLayout({ title: 'T' }).title.width).toBe(TITLE_WIDTH)
    expect(cardLayout({ title: 'T', description: 'd' }).description!.width).toBe(CARD_INNER_WIDTH)
  })

  it('ignores type fields and tags', () => {
    const plain = cardLayout({ title: 'Find a plumber' })
    const rich = cardLayout({
      title: 'Find a plumber',
      ...{ type: 'user_job', data: { jobStatement: 'When a pipe bursts, I want help fast' }, tags: ['a', 'b'] },
    } as Parameters<typeof cardLayout>[0])
    expect(rich).toEqual(plain)
  })

  it('entityHeight matches the layout height', () => {
    const e = { title: 'A fairly long title that will wrap onto a second line', description: 'detail '.repeat(40) }
    expect(entityHeight(e)).toBe(cardLayout(e).height)
  })
})

describe('line counter', () => {
  it('uses an installed counter for every box, with the box width and font', () => {
    const calls: Array<[string, number, number]> = []
    setLineCounter((text, font, width) => { calls.push([text, font.size, width]); return text === 'four' ? 4 : 1 })
    const l = cardLayout({ title: 'four', description: 'one' })
    expect(l.title.lines).toBe(4)
    expect(l.description!.lines).toBe(1)
    expect(calls).toContainEqual(['four', TITLE_FONT.size, TITLE_WIDTH])
    expect(calls).toContainEqual(['one', BODY_FONT.size, CARD_INNER_WIDTH])
  })

  it('caches results until the counter is replaced', () => {
    let n = 0
    setLineCounter(() => { n++; return 2 })
    countLines('same', BODY_FONT, 100)
    countLines('same', BODY_FONT, 100)
    expect(n).toBe(1)
    setLineCounter(() => { n++; return 3 })
    expect(countLines('same', BODY_FONT, 100)).toBe(3)
    expect(n).toBe(2)
  })

  it('never reports fewer than one line', () => {
    setLineCounter(() => 0)
    expect(cardLayout({ title: '' }).title.lines).toBe(1)
  })
})

describe('cardFieldAt', () => {
  it('maps a point to the title or the description box', () => {
    const l = cardLayout({ title: 'T', description: 'd' })
    expect(cardFieldAt(l, l.title.y + 1)).toBe('title')
    expect(cardFieldAt(l, l.description!.y + 1)).toBe('description')
    // Empty space below the title also targets the description (adds one)
    const bare = cardLayout({ title: 'T' })
    expect(cardFieldAt(bare, bare.height - 5)).toBe('description')
  })
})
