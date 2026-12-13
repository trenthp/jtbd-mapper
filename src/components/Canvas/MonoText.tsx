'use client'

import { Shape } from 'react-konva'
import Konva from 'konva'
import { cardFontFamily, type MonoFont } from '@/lib/canvas/cardLayout'

interface MonoTextProps {
  x: number
  y: number
  /** Height of the row; the text is centred in it vertically. */
  height: number
  text: string
  font: MonoFont
  fill: string
}

/**
 * One line of letter-spaced monospace text (card type labels and tags).
 * Konva.Text draws letter-spaced text one glyph at a time, measuring each,
 * on every redraw; this sets the canvas's own letterSpacing and draws the
 * line in one call. Width is known without measuring (see monoTextWidth),
 * so callers fit the text beforehand. Never listens for events.
 */
export function MonoText({ x, y, height, text, font, fill }: MonoTextProps) {
  const sceneFunc = (ctx: Konva.Context) => {
    ctx.setAttr('font', `${font.weight} ${font.size}px ${cardFontFamily('mono')}`)
    ctx.setAttr('letterSpacing', `${font.letterSpacing}px`)
    ctx.setAttr('textBaseline', 'middle')
    ctx.setAttr('fillStyle', fill)
    ctx.fillText(text, 0, height / 2)
  }
  return <Shape x={x} y={y} sceneFunc={sceneFunc} listening={false} perfectDrawEnabled={false} />
}
