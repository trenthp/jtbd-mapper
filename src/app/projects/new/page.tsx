'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { FOUNDATION_LAYER_ID, LAYERS_TOP_DOWN, stackLabel } from '@/lib/entityTypes'
import { LayerChip } from '@/components/Marketing/LayerChip'

export default function NewProjectPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        throw new Error('Failed to create project')
      }

      const { project } = await response.json()
      router.push(`/projects/${project.id}`)
    } catch (error) {
      console.error('Error creating project:', error)
      alert('Failed to create project. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  return (
    <div className="page-scroll site-root min-h-dvh bg-paper text-ink">
      <div className="mx-auto max-w-2xl px-4 pt-12 pb-24 sm:px-6 sm:pt-16 lg:px-8">
        <Link
          href="/projects"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-ink underline-offset-4 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to projects
        </Link>

        <h1 className="font-display text-5xl leading-[0.98] font-black tracking-[-0.03em]">New project</h1>
        <p className="mt-3 text-ink-soft">Name it now. You can change the name and description later.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6 border-2 border-ink bg-white p-5 sm:p-6">
          <div>
            <label htmlFor="name" className="mono-label mb-2 block text-ink">
              Project name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              value={formData.name}
              onChange={handleInputChange}
              className="field h-11 px-3 text-base"
              placeholder="Bill splitting app"
            />
          </div>

          <div>
            <label htmlFor="description" className="mono-label mb-2 block text-ink">
              Description <span className="normal-case tracking-normal text-ink-faint">(optional)</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleInputChange}
              className="field px-3 py-2 text-base"
              placeholder="What is this project for?"
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t-2 border-ink pt-6">
            <Link href="/projects" className="btn btn-secondary h-11 px-4 text-sm">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading || !formData.name.trim()}
              className="btn btn-primary h-11 px-4 text-sm"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {loading ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>

        <section className="mt-10">
          <h2 className="mono-label text-ink-soft">Where to start</h2>
          <ol className="mt-3 border-2 border-ink bg-white" aria-label="The four layers, top to bottom">
            {LAYERS_TOP_DOWN.map(layer => (
              <li key={layer.id} className="flex items-start gap-3 border-ink px-3 py-2.5 not-last:border-b-2">
                <LayerChip layer={layer} className="mt-0.5" />
                <p className="text-sm text-ink-soft">
                  <strong className="font-bold text-ink">{stackLabel(layer)}.</strong> {layer.blurb}.
                  {layer.id === FOUNDATION_LAYER_ID && ' Start here, with no solutions.'}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
