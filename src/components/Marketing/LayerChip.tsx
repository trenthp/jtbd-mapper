import { layerDef, stackLabel, type LayerDef } from '@/lib/entityTypes'
import { TONE, layerNo } from './brand'

/**
 * Solid layer-colour block with a mono "02"-style number, optionally
 * followed by a label: `short` ("Specs"), `name` ("Specifications") or
 * `stack` ("Foundation" for layer 1, else the name).
 */
export function LayerChip({
  layer,
  label,
  className = '',
}: {
  layer: LayerDef | number
  label?: 'short' | 'name' | 'stack'
  className?: string
}) {
  const def = typeof layer === 'number' ? layerDef(layer) : layer
  const tone = TONE[def.tone]
  const text = label === 'short' ? def.short : label === 'name' ? def.name : label === 'stack' ? stackLabel(def) : null
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center gap-1.5 px-1.5 font-mono text-[11px] leading-none font-medium tracking-[0.06em] uppercase tabular-nums ${tone.bg} ${tone.fg} ${className}`}
      title={text ? undefined : `Layer ${def.id}: ${def.name}`}
    >
      {layerNo(def.id)}
      {text && <span className="truncate">{text}</span>}
    </span>
  )
}
