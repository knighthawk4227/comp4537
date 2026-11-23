import { MdCalendarToday } from 'react-icons/md'
import { monthCalendarDays } from './data'

export function CalendarSection() {
  return (
    <div className="admin-panel w-40 rounded-2xl p-2 sm:w-56 sm:p-4 lg:w-72">
      <div className="mb-1 flex items-center gap-1.5 sm:mb-2 sm:gap-3">
        <div className="grid h-7 w-7 place-items-center rounded-xl bg-[var(--cg-accent)]/10 text-sm text-[var(--cg-accent)] sm:h-9 sm:w-9 sm:text-lg">
          <MdCalendarToday />
        </div>
        <div className="flex items-center gap-3">
          <p className="m-0 text-[0.62rem] font-extrabold text-[var(--sea-ink)] sm:text-sm">
            Today, May 7
          </p>
        </div>
      </div>

      <div className="grid grid-cols-7 justify-items-center gap-0.5 text-center text-[0.5rem] font-extrabold uppercase tracking-[0.06em] text-[var(--sea-ink-soft)] sm:gap-1 sm:text-[0.58rem]">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => (
          <span key={`${day}-${index}`}>{day}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 justify-items-center gap-0.5 sm:mt-1.5 sm:gap-1">
        {[null, null, null, null].map((_, index) => (
          <span key={`blank-${index}`} className="h-4 w-4 sm:h-6 sm:w-6" />
        ))}
        {monthCalendarDays.map((day) => (
          <div key={day.day} className="group relative">
            <button
              type="button"
              title={day.event ?? `May ${day.day}, 2026`}
              aria-label={
                day.event
                  ? `May ${day.day}, 2026: ${day.event}`
                  : `May ${day.day}, 2026: no scheduled event`
              }
              className={`grid h-4 w-4 place-items-center rounded-full border text-[0.5rem] font-extrabold transition-all focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[var(--sea-ink)]/25 sm:h-6 sm:w-6 sm:text-[0.64rem] ${
                day.today
                  ? 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-white shadow-sm'
                  : day.event
                    ? 'border-[color-mix(in_oklab,var(--cg-accent)_30%,var(--line))] bg-[color-mix(in_oklab,var(--cg-accent)_12%,var(--paper-bg))] text-[var(--cg-accent)] hover:-translate-y-0.5 hover:bg-[color-mix(in_oklab,var(--cg-accent)_18%,var(--paper-bg))]'
                    : 'border-transparent text-[var(--sea-ink-soft)] hover:border-[var(--line)] hover:bg-[var(--chip-bg)]'
              }`}
            >
              {day.day}
            </button>
            {day.event ? (
              <div className="pointer-events-none absolute bottom-[calc(100%+0.5rem)] left-1/2 z-20 hidden w-44 -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--surface-strong)] p-3 text-left shadow-xl backdrop-blur group-hover:block group-focus-within:block">
                <p className="m-0 text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-[var(--cg-accent)]">
                  May {day.day}, 2026
                </p>
                <h3 className="m-0 mt-1 text-sm font-extrabold leading-tight text-[var(--sea-ink)] text-wrap">
                  {day.event}
                </h3>
                <div className="mt-2 inline-flex rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-2 py-1 text-[0.62rem] font-bold text-[var(--sea-ink-soft)]">
                  {day.type} moderation
                </div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
