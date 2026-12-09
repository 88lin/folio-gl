import type { Project } from '../../shared/types'

/** All projects, fetched once and shared by every page (same key = one request). */
export function useProjects() {
  return useFetch<Project[]>('/api/projects', {
    key: 'projects',
    default: () => [],
  })
}
