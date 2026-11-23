import { useState } from 'react'
import { MdSearch, MdTune, MdCheck } from 'react-icons/md' // MdTune looks like a great filter icon
import { CATEGORIES } from '#/data/categories'

export default function SearchAndFilter() {
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState('All')

  return (
    <div className="relative flex w-full max-w-md items-center gap-2">
      {/* 1. The Search Bar */}
      <div className="relative flex-1">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-xl text-[var(--sea-ink-soft)]" />
        <input
          type="text"
          placeholder="Search based on title, author, or category..."
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--header-bg)] py-2 pl-10 pr-4 text-sm text-[var(--sea-ink)] outline-none transition-colors focus:border-[var(--sea-ink)]"
        />
      </div>

      {/* 2. The Filter Button */}
      <button
        onClick={() => setIsFilterOpen(!isFilterOpen)}
        className={`flex h-10 items-center justify-center gap-2 rounded-xl border p-2 px-3 text-sm font-bold transition-colors ${
          isFilterOpen
            ? 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-white'
            : 'border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]'
        }`}
      >
        <MdTune className="text-lg" />
        <span className="hidden sm:block">Filter</span>
      </button>

      {/* 3. The Filter Dropdown Menu */}
      {isFilterOpen && (
        <div className="animate-drop-in absolute right-0 top-12 z-50 w-48 rounded-xl border border-[var(--line)] bg-[var(--header-bg)] p-2 shadow-xl">
          <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-[var(--sea-ink-soft)]">
            Categories
          </p>
          <div className="flex flex-col gap-1">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => {
                  setActiveCategory(category)
                  setIsFilterOpen(false) // Close menu after selecting
                }}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold text-[var(--sea-ink)] transition-colors hover:bg-[var(--link-bg-hover)]"
              >
                {category}
                {/* Show a checkmark next to the active category */}
                {activeCategory === category && <MdCheck className="text-lg" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
