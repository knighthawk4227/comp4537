import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState, useRef } from 'react'
import { getIssues } from '@/lib/issues'
import type { Issue } from '@/data/issues'
import { Search, X } from 'lucide-react'

export const Route = createFileRoute('/archive/')({
  loader: async () => {
    try {
      return await getIssues()
    } catch {
      return []
    }
  },
  component: ArchiveGrid,
})

// Amount of articles to load for user. 9 is good for slightly slower internet
const ARTICLE_LOAD_AMOUNT = 9

function getIssueYears(date: string) {
  const years = date.match(/\d{4}|\d{2}/g) ?? []

  const fullYears: string[] = []

  for (let i = 0; i < years.length; i++) {
    const year = years[i]

    if (year.length === 4) {
      fullYears.push(year)
      continue
    }

    const previousFullYear = fullYears.at(-1)

    if (previousFullYear) {
      const century = previousFullYear.slice(0, 2)
      fullYears.push(`${century}${year}`)
    }
  }

  return fullYears
}

function getIssueNumbers(num: string) {
  const parts = num.match(/\d+/g) ?? []

  if (parts.length >= 2 && num.includes('-')) {
    const start = Number(parts[0])
    const end = Number(parts[1])

    return Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }

  return parts.map(Number)
}

function getPrimaryIssueNumber(num: string) {
  return getIssueNumbers(num)[0] ?? 0
}

type YearDropdownProps = {
  years: string[]
  value: string
  onChange: (value: string) => void
}

function YearDropdown({ years, value, onChange }: YearDropdownProps) {
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedLabel = value === 'all' ? 'All years' : value

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div ref={dropdownRef} className="relative w-full sm:w-52">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-lg bg-[#2a2f3b] px-3 py-2.5 text-left text-sm text-white shadow-md transition hover:bg-[#323741]"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{selectedLabel}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          className={`h-3 w-5 fill-white transition-transform duration-300 ${open ? 'rotate-0' : '-rotate-90'}`}
          aria-hidden="true"
        >
          <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
        </svg>
      </button>

      <div
        className={`absolute left-0 top-full z-20 mt-2 w-full overflow-hidden rounded-lg bg-[#2a2f3b] shadow-lg transition-all duration-300 ${open ? 'max-h-96 opacity-100' : 'pointer-events-none max-h-0 opacity-0'}`}
      >
        <div className="flex max-h-72 flex-col overflow-auto p-1">
          <button
            type="button"
            onClick={() => {
              onChange('all')
              setOpen(false)
            }}
            className={`rounded-md px-3 py-2 text-left text-sm transition hover:bg-[#323741] ${value === 'all' ? 'hidden' : 'text-white'}`}
          >
            All years
          </button>

          {years.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => {
                onChange(year)
                setOpen(false)
              }}
              className={`rounded-md px-3 py-2 text-left text-sm text-white transition hover:bg-[#323741] ${value === year ? 'hidden' : ''}`}
            >
              {year}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ArchiveCard({ issue }: { issue: Issue }) {
  return (
    <article className="group">
      <Link to="/archive/$issueNum" params={{ issueNum: issue.num }}>
        <div className="relative overflow-hidden rounded-2xl shadow-lg transition-all duration-500 group-hover:-translate-y-2 group-hover:shadow-2xl">
          <img
            loading="lazy"
            src={issue.image}
            alt={`Common Ground ${issue.num}`}
            className="w-full h-auto transition-transform duration-700 group-hover:scale-110"
          />
        </div>
      </Link>

      <div className="mt-6 space-y-4">
        <div className="flex items-center gap-5 text-neutral-600">
          <span>Common Ground {issue.num}</span>
          <span>·</span>
          <span>{issue.date}</span>
        </div>

        <Link
          to="/archive/$issueNum"
          params={{ issueNum: issue.num }}
          className="inline-flex items-center gap-3 font-semibold text-emerald-700 transition-all duration-300 group-hover:gap-5"
        >
          Read this issue
          <span className="transition-transform duration-300 group-hover:translate-x-1">
            →
          </span>
        </Link>
      </div>
    </article>
  )
}

function ArchiveGrid() {
  const issues = Route.useLoaderData()

  const [search, setSearch] = useState('')
  const [year, setYear] = useState('all')
  const [visibleCount, setVisibleCount] = useState(ARTICLE_LOAD_AMOUNT)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const years = useMemo(() => {
    return Array.from(
      new Set(issues.flatMap((issue) => getIssueYears(issue.date))),
    ).sort((a, b) => Number(b) - Number(a))
  }, [issues])

  const filteredIssues = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    const hasSearch = normalizedSearch !== ''

    return issues
      .filter((issue) => {
        const issueNumbers = getIssueNumbers(issue.num)
        const issueYears = getIssueYears(issue.date)

        const matchesSearch =
          !hasSearch ||
          issueNumbers.some((issueNumber) =>
            String(issueNumber).includes(normalizedSearch),
          )

        const matchesYear = year === 'all' || issueYears.includes(year)

        return matchesSearch && matchesYear
      })
      .sort((a, b) => {
        const aNum = getPrimaryIssueNumber(a.num)
        const bNum = getPrimaryIssueNumber(b.num)

        return hasSearch ? aNum - bNum : bNum - aNum
      })
  }, [issues, search, year])

  const visibleIssues = filteredIssues.slice(0, visibleCount)

  // check current and load ARTICLE_LOAD_AMOUNT in increments to not overload
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisibleCount((prev) =>
          Math.min(prev + ARTICLE_LOAD_AMOUNT, filteredIssues.length),
        )
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [filteredIssues.length])

  // when search reset back to ARTICLE_LOAD_AMOUNT
  useEffect(() => {
    setVisibleCount(ARTICLE_LOAD_AMOUNT)
  }, [search, year])

  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      {/* Container aligned to left and matching the grid's max-width */}
      <div className="w-full px-4 sm:px-6 py-8 text-left">
        <h1 className="display-title mb-4 text-4xl font-extrabold text-[var(--sea-ink)] tracking-tight">
          Welcome to the Common Ground Archives
        </h1>

        <p className="mb-8 text-lg text-neutral-600 max-w-2xl">
          Browse past issues of Common Ground by issue number or year.
        </p>

        {/* Search & Filter aligned left */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center max-w-4xl">
          <div className="relative w-full sm:flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--sea-ink-soft)]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by issue number..."
              className="w-full h-11 pl-10 pr-10 rounded-xl border border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lagoon)] transition"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--sea-ink-soft)] hover:text-[var(--sea-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="w-full sm:w-44">
            <YearDropdown years={years} value={year} onChange={setYear} />
          </div>
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-10 text-center text-neutral-600">
          No issues found.
        </div>
      ) : (
        <div className="grid gap-10 md:grid-cols-3">
          {visibleIssues.map((issue: Issue) => (
            <ArchiveCard key={issue.num} issue={issue} />
          ))}
        </div>
      )}
      <div ref={sentinelRef} />
    </section>
  )
}
