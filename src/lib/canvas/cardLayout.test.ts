import { afterEach, describe, it, expect } from 'vitest'
import {
  cardLayout, cardFieldAt, countLines, entityHeight, estimateLines, setLineCounter,
  BODY_FONT, CARD_INNER_WIDTH, CARD_MIN_HEIGHT, CARD_PADDING, CARD_WIDTH, TITLE_FONT, TITLE_WIDTH, DETAILS_BUTTON,
  BAND_HEIGHT, BAND_RULE, LABEL_ROW, LABEL_FONT, TAG, TAG_FONT, MONO_ADVANCE,
  cardFontFamily, setCardFontFamilies, cardTypeLabel, fitMonoText, monoTextWidth, labelRowLayout,
} from './cardLayout'

afterEach(() => { setLineCounter(null); setCardFontFamilies(null) })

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

  it('title and description are set in the sans family', () => {
    const families: string[] = []
    setLineCounter((_text, font) => { families.push(font.family); return 1 })
    cardLayout({ title: 'x', description: 'y' })
    expect(families).toEqual(['sans', 'sans'])
  })

  it('replacing the font families clears cached counts', () => {
    let n = 0
    setLineCounter(() => { n++; return 2 })
    countLines('same', TITLE_FONT, 100)
    countLines('same', TITLE_FONT, 100)
    expect(n).toBe(1)
    setCardFontFamilies({ sans: '__Archivo_abc, sans-serif' })
    expect(cardFontFamily('sans')).toBe('__Archivo_abc, sans-serif')
    countLines('same', TITLE_FONT, 100)
    expect(n).toBe(2)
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

describe('slab card structure', () => {
  it('stacks band, rule, label row, title and description without overlap', () => {
    const l = cardLayout({ title: 'T', description: 'd' })
    expect(LABEL_ROW.y).toBeGreaterThanOrEqual(BAND_HEIGHT + BAND_RULE)
    expect(l.title.y).toBeGreaterThanOrEqual(LABEL_ROW.y + LABEL_ROW.height)
    expect(l.description!.y).toBeGreaterThan(l.title.y + l.title.height)
    expect(l.height).toBeGreaterThanOrEqual(l.description!.y + l.description!.height + CARD_PADDING)
  })

  it('title line height and description line height follow the fonts', () => {
    setLineCounter((text) => text.split('|').length)
    const l = cardLayout({ title: 'a|b', description: 'a|b|c' })
    expect(l.title.height).toBeCloseTo(2 * TITLE_FONT.size * TITLE_FONT.lineHeight)
    expect(l.description!.height).toBeCloseTo(3 * BODY_FONT.size * BODY_FONT.lineHeight)
  })

  it('the details button sits on the first title line, clear of the label row', () => {
    const l = cardLayout({ title: 'T' })
    expect(DETAILS_BUTTON.inset).toBeLessThan(CARD_PADDING)
    expect(l.title.y + TITLE_FONT.size * TITLE_FONT.lineHeight / 2 - DETAILS_BUTTON.size / 2)
      .toBeGreaterThanOrEqual(LABEL_ROW.y + LABEL_ROW.height - 4)
  })
})

describe('label row', () => {
  it('formats the type label with a two-digit layer number', () => {
    expect(cardTypeLabel(2, 'Functional Spec')).toBe('02 · FUNCTIONAL SPEC')
    expect(cardTypeLabel(1, 'User Job')).toBe('01 · USER JOB')
  })

  it('measures monospace text from the advance width plus letter spacing', () => {
    expect(monoTextWidth('ABCD', LABEL_FONT)).toBeCloseTo(4 * (LABEL_FONT.size * MONO_ADVANCE + LABEL_FONT.letterSpacing))
    expect(monoTextWidth('', LABEL_FONT)).toBe(0)
  })

  it('cuts text that does not fit with an ellipsis, and leaves text that does', () => {
    expect(fitMonoText('SHORT', LABEL_FONT, 200)).toBe('SHORT')
    const cut = fitMonoText('03 · INFORMATION ARCHITECTURE', LABEL_FONT, 100)
    expect(cut.endsWith('…')).toBe(true)
    expect(monoTextWidth(cut, LABEL_FONT)).toBeLessThanOrEqual(100 + LABEL_FONT.letterSpacing)
    expect(fitMonoText('ABC', LABEL_FONT, 0)).toBe('')
  })

  it('without tags the label spans the inner width and fits common type names', () => {
    const row = labelRowLayout('02 · FUNCTIONAL SPEC')
    expect(row.tags).toEqual([])
    expect(row.label.x).toBe(CARD_PADDING)
    expect(row.label.width).toBe(CARD_INNER_WIDTH)
    expect(row.label.text).toBe('02 · FUNCTIONAL SPEC')
    expect(labelRowLayout('02 · CONTENT REQUIREMENT').label.text).toBe('02 · CONTENT REQUIREMENT')
  })

  it('right-aligns tags in order and shortens the label to make room', () => {
    const row = labelRowLayout('03 · INFORMATION ARCHITECTURE', ['REVIEW', 'UNTRACED'])
    const [review, untraced] = row.tags
    expect(review.text).toBe('REVIEW')
    expect(untraced.text).toBe('UNTRACED')
    expect(untraced.x + untraced.width).toBe(CARD_WIDTH - CARD_PADDING)
    expect(review.x + review.width).toBe(untraced.x - TAG.gap)
    expect(untraced.width).toBeGreaterThanOrEqual(monoTextWidth('UNTRACED', TAG_FONT))
    expect(row.label.x + row.label.width).toBeLessThanOrEqual(review.x)
    expect(row.label.text.endsWith('…')).toBe(true)
    expect(monoTextWidth(row.label.text, LABEL_FONT) - LABEL_FONT.letterSpacing).toBeLessThanOrEqual(row.label.width)
    for (const t of row.tags) {
      expect(t.y).toBeGreaterThanOrEqual(LABEL_ROW.y)
      expect(t.y + t.height).toBeLessThanOrEqual(LABEL_ROW.y + LABEL_ROW.height)
    }
  })
})
