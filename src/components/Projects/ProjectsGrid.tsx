'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Project } from '@prisma/client'

export function ProjectsGrid() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects')
      const data = await response.json()
      setProjects(data.projects || [])
    } catch (error) {
      console.error('Error fetching projects:', error)
      setProjects([])
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }


  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading projects">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="animate-pulse border-2 border-ink bg-white p-5">
            <div className="mb-3 h-6 w-2/3 bg-paper-deep" />
            <div className="mb-2 h-4 bg-paper-deep" />
            <div className="mb-5 h-4 w-1/2 bg-paper-deep" />
            <div className="h-3 w-40 bg-paper-deep" />
          </div>
        ))}
      </div>
    )
  }

  if (!projects || projects.length === 0) {
    return (
      <div className="border-2 border-ink bg-white p-8 sm:p-10">
        <h3 className="font-display text-2xl font-black tracking-[-0.02em] text-ink">No projects yet</h3>
        <p className="mt-2 mb-6 text-ink-soft">Start one and lay its foundation first.</p>
        <Link href="/projects/new" className="btn btn-primary h-11 px-4 text-sm">
          Create project
        </Link>
      </div>
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/projects/${project.id}`}
            className="group flex h-full flex-col border-2 border-ink bg-white p-5 text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            <h3 className="text-lg leading-tight font-bold">{project.name}</h3>
            {project.description && (
              <p className="mt-2 line-clamp-2 text-sm text-ink-soft group-hover:text-paper/80">{project.description}</p>
            )}
            <p className="mono-label mt-auto pt-5 text-ink-soft group-hover:text-paper/80">
              Updated {formatDate(project.updatedAt.toString())}
              <span aria-hidden="true"> · </span>
              Created {formatDate(project.createdAt.toString())}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  )
}
