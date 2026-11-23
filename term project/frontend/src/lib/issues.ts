import type { Issue } from '@/data/issues'
import { BASE_URL } from '@/lib/api'

let issuesCache: Issue[] | null = null
let issuesPromise: Promise<Issue[]> | null = null

export async function getIssues() {
  if (issuesCache) return issuesCache

  if (!issuesPromise) {
    issuesPromise = fetch(`${BASE_URL}/api/archive`)
      .then((res) => {
        if (!res.ok) {
          throw new Error('Failed to fetch archive issues')
        }
        return res.json()
      })
      .then((data: Issue[]) => {
        const resolved = data.map((issue) => ({
          ...issue,
          image: `${BASE_URL}${issue.image}`,
          pdf: `${BASE_URL}${issue.pdf}`,
        }))
        issuesCache = resolved
        return resolved
      })
  }

  return issuesPromise
}

export function clearIssuesCache() {
  issuesCache = null
  issuesPromise = null
}
