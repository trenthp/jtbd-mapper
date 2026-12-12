import { useMemo } from 'react'
import { useEntityStore } from '@/stores/entityStore'
import { EntityWithRelations, LayerConnectionWithEntities } from '@/lib/types'

export interface OtherLayerData {
  layer: number
  /** Layers away from the current one (always ≥ 1). */
  distance: number
  entities: EntityWithRelations[]
  /** Connections not touching the current layer whose farther end is on this layer. */
  connections: LayerConnectionWithEntities[]
}

/**
 * Entities and connections split into the current layer and every other
 * layer. `otherLayers` is ordered farthest first, i.e. in paint order, so
 * nearer layers draw over farther ones.
 */
export function useLayerData(layer: number) {
  const entities = useEntityStore(s => s.entities)
  const connections = useEntityStore(s => s.connections)

  return useMemo(() => {
    const currentEntities: EntityWithRelations[] = []
    const currentConnections: LayerConnectionWithEntities[] = []
    const others = new Map<number, OtherLayerData>()
    const other = (l: number) => {
      let data = others.get(l)
      if (!data) {
        data = { layer: l, distance: Math.abs(l - layer), entities: [], connections: [] }
        others.set(l, data)
      }
      return data
    }

    entities.forEach(e => {
      if (e.layer === layer) currentEntities.push(e)
      else other(e.layer).entities.push(e)
    })
    connections.forEach(c => {
      if (c.fromLayer === layer || c.toLayer === layer) {
        currentConnections.push(c)
        return
      }
      // Paint with the fainter (farther) end so the line sits beneath both cards
      const far = Math.abs(c.fromLayer - layer) >= Math.abs(c.toLayer - layer) ? c.fromLayer : c.toLayer
      other(far).connections.push(c)
    })

    const otherLayers = Array.from(others.values())
      .sort((a, b) => b.distance - a.distance || b.layer - a.layer)

    return { currentEntities, currentConnections, otherLayers }
  }, [entities, connections, layer])
}
