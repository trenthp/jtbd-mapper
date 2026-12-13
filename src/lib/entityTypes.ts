// Single source of truth for layers, entity types, and the editable fields
// of each type's `data` JSON. Used by the header, tool strip, outline,
// inspector, and landing page.
import type { LucideIcon } from 'lucide-react'
import {
  User, Target, FileText, Settings, Database, MousePointer, Layout, Navigation, Box, StickyNote,
} from 'lucide-react'

export interface LayerDef {
  id: number
  name: string
  short: string
  blurb: string
  /** Brand colour of the layer. Hex values and class names live in TONE
   *  (components/Marketing/brand.ts), mirrored by --color-l1..l4. */
  tone: 'blue' | 'green' | 'purple' | 'orange'
  /** Layer colour as hex, for the canvas (card bands, connection lines),
   *  which can't read CSS variables. Same values as --color-l1..l4. */
  color: string
}

/** Layers in id order, foundation first. Stacked depictions show them the
 *  other way up (see LAYERS_TOP_DOWN): layer 4 at the top, layer 1 at the
 *  bottom, because everything above the foundation is built on it. */
export const LAYERS: LayerDef[] = [
  { id: 1, name: 'Jobs & Objectives', short: 'Jobs', blurb: 'User jobs, business objectives, and secondary considerations', tone: 'orange', color: '#ff6b1a' },
  { id: 2, name: 'Specifications', short: 'Specs', blurb: 'Functional specs, content requirements, and system needs', tone: 'purple', color: '#9466ff' },
  { id: 3, name: 'Interactions', short: 'Flows', blurb: 'Interaction flows and information architecture', tone: 'green', color: '#17a85a' },
  { id: 4, name: 'Interface Design', short: 'UI', blurb: 'Screens and components that deliver each interaction', tone: 'blue', color: '#2450e6' },
]

/** Layer 1 is the protected foundation: what must stay true, with no
 *  solutions in it. Every layer above it traces back down to it. */
export const FOUNDATION_LAYER_ID = 1

/** Layers as a stack is drawn, top to bottom: 4 first, the foundation last. */
export const LAYERS_TOP_DOWN: LayerDef[] = [...LAYERS].reverse()

/** Short label for a layer in a stack: "Foundation" for layer 1, else its name. */
export function stackLabel(layer: LayerDef): string {
  return layer.id === FOUNDATION_LAYER_ID ? 'Foundation' : layer.name
}

export function layerDef(id: number): LayerDef {
  return LAYERS.find(l => l.id === id) ?? LAYERS[0]
}

export type FieldKind = 'text' | 'textarea' | 'select' | 'list'

export interface FieldDef {
  key: string
  label: string
  kind: FieldKind
  options?: string[]
  placeholder?: string
}

export interface EntityTypeDef {
  type: string
  name: string
  layer: number
  icon: LucideIcon
  /** Tailwind text colour class for icons */
  color: string
  /** Pastel fill, used only by marketing illustrations (canvas cards are white with a layer band) */
  fill: string
  /** Optional fields inside the entity's `data` JSON, in display order. New
   *  entities start with none; the inspector adds them on request. */
  fields: FieldDef[]
}

const text = (key: string, label: string, placeholder?: string): FieldDef => ({ key, label, kind: 'text', placeholder })
const area = (key: string, label: string, placeholder?: string): FieldDef => ({ key, label, kind: 'textarea', placeholder })
const select = (key: string, label: string, options: string[]): FieldDef => ({ key, label, kind: 'select', options })
const list = (key: string, label: string, placeholder?: string): FieldDef => ({ key, label, kind: 'list', placeholder })

export const ENTITY_TYPES: EntityTypeDef[] = [
  {
    type: 'user_job', name: 'User Job', layer: 1, icon: User, color: 'text-blue-600', fill: '#dbeafe',
    fields: [
      area('jobStatement', 'Job statement', 'When I…, I want to…, so I can…'),
      select('type', 'Job type', ['functional', 'emotional', 'social']),
      text('userSegment', 'User segment'),
      select('priority', 'Priority', ['high', 'medium', 'low']),
      select('frequency', 'Frequency', ['daily', 'weekly', 'monthly', 'rarely']),
      list('successCriteria', 'Success criteria'),
      list('painPoints', 'Pain points'),
      list('currentSolutions', 'Current solutions'),
    ],
  },
  {
    type: 'business_objective', name: 'Business Objective', layer: 1, icon: Target, color: 'text-amber-600', fill: '#fef3c7',
    fields: [
      select('category', 'Category', ['revenue', 'cost', 'risk', 'experience', 'operational']),
      text('metric', 'Metric'),
      text('target', 'Target'),
      text('timeframe', 'Timeframe'),
      text('stakeholder', 'Stakeholder'),
    ],
  },
  {
    type: 'secondary_consideration', name: 'Secondary Consideration', layer: 1, icon: FileText, color: 'text-violet-600', fill: '#f3e8ff',
    fields: [
      select('category', 'Category', ['constraint', 'assumption', 'dependency', 'risk']),
      select('impact', 'Impact', ['high', 'medium', 'low']),
      select('likelihood', 'Likelihood', ['high', 'medium', 'low']),
    ],
  },
  {
    type: 'functional_spec', name: 'Functional Spec', layer: 2, icon: Settings, color: 'text-green-600', fill: '#dcfce7',
    fields: [
      select('specType', 'Spec type', ['feature', 'capability', 'integration', 'constraint']),
      select('priority', 'Priority', ['must-have', 'should-have', 'could-have', 'wont-have']),
      select('effort', 'Effort', ['xs', 's', 'm', 'l', 'xl']),
      list('acceptanceCriteria', 'Acceptance criteria'),
      list('businessRules', 'Business rules'),
      list('dependencies', 'Dependencies'),
    ],
  },
  {
    type: 'content_requirement', name: 'Content Requirement', layer: 2, icon: FileText, color: 'text-pink-600', fill: '#fce7f3',
    fields: [
      select('contentType', 'Content type', ['copy', 'image', 'video', 'data', 'document']),
      area('purpose', 'Purpose'),
      list('audience', 'Audience'),
      text('tone', 'Tone'),
      text('length', 'Length'),
      text('format', 'Format'),
      text('source', 'Source'),
    ],
  },
  {
    type: 'system_requirement', name: 'System Requirement', layer: 2, icon: Database, color: 'text-sky-600', fill: '#e0f2fe',
    fields: [
      select('systemType', 'System type', ['database', 'api', 'service', 'integration']),
      list('technology', 'Technology'),
      list('performance', 'Performance'),
      list('security', 'Security'),
      list('scalability', 'Scalability'),
    ],
  },
  {
    type: 'interaction_spec', name: 'Interaction Spec', layer: 3, icon: MousePointer, color: 'text-orange-600', fill: '#ffedd5',
    fields: [
      select('interactionType', 'Interaction type', ['user-flow', 'user-story', 'use-case', 'scenario']),
      text('actor', 'Actor'),
      text('trigger', 'Trigger'),
      list('steps', 'Steps'),
      list('alternativeFlows', 'Alternative flows'),
      list('exceptions', 'Exceptions'),
    ],
  },
  {
    type: 'information_architecture', name: 'Information Architecture', layer: 3, icon: Layout, color: 'text-sky-600', fill: '#f0f9ff',
    fields: [
      select('structureType', 'Structure', ['hierarchy', 'taxonomy', 'choreography', 'ecosystem']),
      list('elements', 'Elements'),
      list('relationships', 'Relationships'),
      list('navigation', 'Navigation'),
    ],
  },
  {
    type: 'interface_element', name: 'Interface Element', layer: 4, icon: Layout, color: 'text-emerald-600', fill: '#ecfdf5',
    fields: [
      select('elementType', 'Element type', ['page', 'component', 'pattern', 'template']),
      list('functionality', 'Functionality'),
      list('content', 'Content'),
      list('interactions', 'Interactions'),
      list('states', 'States'),
    ],
  },
  {
    type: 'navigation_design', name: 'Navigation Design', layer: 4, icon: Navigation, color: 'text-fuchsia-600', fill: '#fdf4ff',
    fields: [
      select('navType', 'Navigation type', ['primary', 'secondary', 'utility', 'contextual']),
      select('structure', 'Structure', ['linear', 'hierarchical', 'hub', 'web']),
      list('elements', 'Elements'),
      list('behavior', 'Behaviour'),
    ],
  },
]

/** A blank sticky: title and description only, usable on any layer and
 *  convertible to one of that layer's types later. */
export const STICKY: EntityTypeDef = { type: 'note', name: 'Sticky', layer: 0, icon: StickyNote, color: 'text-yellow-600', fill: '#fef9c3', fields: [] }

const GENERIC: EntityTypeDef = { type: 'entity', name: 'Entity', layer: 0, icon: Box, color: 'text-gray-500', fill: '#f9fafb', fields: [] }

export function typesForLayer(layer: number): EntityTypeDef[] {
  return ENTITY_TYPES.filter(t => t.layer === layer)
}

export function typeDef(type: string): EntityTypeDef {
  if (type === STICKY.type) return STICKY
  return ENTITY_TYPES.find(t => t.type === type) ?? { ...GENERIC, name: formatTypeName(type) }
}

export function formatTypeName(type: string) {
  return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

export const CONNECTION_TYPES = ['SUPPORTS', 'DERIVES_FROM', 'CONFLICTS_WITH', 'INFORMS'] as const
export const CONNECTION_STRENGTHS = ['STRONG', 'MEDIUM', 'WEAK'] as const
export const ENTITY_STATUSES = ['ACTIVE', 'DRAFT', 'ARCHIVED'] as const
