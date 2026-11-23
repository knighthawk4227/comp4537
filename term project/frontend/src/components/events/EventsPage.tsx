import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
} from 'lucide-react'

import { Button } from '#/components/ui/button'
import {
  formatEventDate,
  formatEventTimeRange,
  isUpcomingEvent,
  type EventSummary,
} from '#/lib/events'

type CalendarDay = {
  date: Date
  events: EventSummary[]
  isCurrentMonth: boolean
}

type EventsPageProps = {
  events: EventSummary[]
}

const MAX_UPCOMING_EVENTS = 4

const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

const monthFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
})

const mobileDateFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

function isSameMonth(date: Date, year: number, month: number) {
  return date.getFullYear() === year && date.getMonth() === month
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function eventOccursOnDay(event: EventSummary, date: Date) {
  const eventDate = new Date(event.startsAt)
  return (
    eventDate.getFullYear() === date.getFullYear() &&
    eventDate.getMonth() === date.getMonth() &&
    eventDate.getDate() === date.getDate()
  )
}

function buildCalendarDays(monthDate: Date, events: EventSummary[]) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const calendarStart = new Date(year, month, 1 - firstDay.getDay())
  const visibleCellCount = firstDay.getDay() + lastDay.getDate() <= 35 ? 35 : 42
  const calendarEnd = new Date(
    year,
    month,
    visibleCellCount - firstDay.getDay(),
  )

  const days: CalendarDay[] = []
  for (
    let cursor = new Date(calendarStart);
    cursor <= calendarEnd;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const date = new Date(cursor)
    days.push({
      date,
      isCurrentMonth: date.getMonth() === month,
      events: events.filter((event) => eventOccursOnDay(event, date)),
    })
  }

  return days
}

function EventCalendar({
  currentMonth,
  minimumMonth,
  events,
  onPrevMonth,
  onNextMonth,
}: {
  currentMonth: Date
  minimumMonth: Date
  events: EventSummary[]
  onPrevMonth: () => void
  onNextMonth: () => void
}) {
  const days = useMemo(
    () => buildCalendarDays(currentMonth, events),
    [currentMonth, events],
  )

  const weeks = useMemo(() => {
    const rows: CalendarDay[][] = []
    for (let index = 0; index < days.length; index += 7) {
      rows.push(days.slice(index, index + 7))
    }
    return rows
  }, [days])

  const daysWithEvents = days.filter(
    (day) => day.isCurrentMonth && day.events.length > 0,
  )
  const canGoToPreviousMonth = currentMonth.getTime() > minimumMonth.getTime()

  return (
    <section
      id="events-calendar"
      className="mt-20 rounded-[2rem] border border-[var(--line)] bg-white shadow-sm"
    >
      <div className="flex flex-col gap-4 border-b border-[var(--line)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[var(--cg-accent)]">
            Calendar View
          </p>
          <h2 className="mt-2 display-title text-3xl font-extrabold tracking-tight text-[var(--sea-ink)]">
            {monthFormatter.format(currentMonth)}
          </h2>
          <p className="mt-2 text-sm font-semibold text-[var(--sea-ink-soft)]">
            View all events by month.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={onPrevMonth}
            disabled={!canGoToPreviousMonth}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={onNextMonth}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="lg:hidden px-5 py-6 sm:px-8">
        {daysWithEvents.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--header-bg)] px-4 py-6 text-sm text-[var(--sea-ink-soft)]">
            No events are scheduled in this month.
          </p>
        ) : (
          <div className="space-y-5">
            {daysWithEvents.map((day) => (
              <div
                key={day.date.toISOString()}
                className="rounded-2xl border border-[var(--line)] bg-[var(--header-bg)] p-4"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--cg-accent)]">
                      {mobileDateFormatter.format(day.date)}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[var(--sea-ink-soft)]">
                      {day.events.length} scheduled
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {day.events.map((event) => (
                    <Link
                      key={event.id}
                      to="/events/$eventId"
                      params={{ eventId: event.slug }}
                      className="block rounded-xl border border-[var(--line)] bg-white p-4 transition hover:border-[var(--cg-accent)] hover:bg-[var(--paper-bg)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-extrabold text-[var(--sea-ink)]">
                            {event.title}
                          </h3>
                          <p className="mt-1 text-sm text-[var(--sea-ink-soft)]">
                            {formatEventTimeRange(event)}
                          </p>
                        </div>
                        <span className="rounded-full border border-[var(--line)] bg-[var(--header-bg)] px-2.5 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-[var(--sea-ink-soft)]">
                          {event.category}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="hidden lg:block">
        <div className="grid grid-cols-7 border-b border-[var(--line)] bg-[var(--header-bg)] text-center text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--sea-ink-soft)]">
          {weekdayLabels.map((weekday) => (
            <div key={weekday} className="px-2 py-4">
              {weekday}
            </div>
          ))}
        </div>

        <div className="grid auto-rows-[minmax(7.5rem,auto)] grid-cols-7">
          {weeks.flatMap((week) =>
            week.map((day, dayIndex) => (
              <div
                key={day.date.toISOString()}
                className={`min-w-0 border-b border-[var(--line)] p-2.5 ${
                  dayIndex === 6 ? '' : 'border-r'
                } ${
                  day.isCurrentMonth
                    ? 'bg-white'
                    : 'bg-slate-50 text-[var(--sea-ink-soft)] opacity-70'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[var(--sea-ink)]">
                    {day.date.getDate()}
                  </span>
                  {day.events.length > 0 ? (
                    <span className="rounded-full bg-[var(--cg-accent)]/10 px-2 py-0.5 text-[0.65rem] font-extrabold text-[var(--cg-accent)]">
                      {day.events.length}
                    </span>
                  ) : null}
                </div>

                <div className="space-y-2">
                  {day.events.map((event) => (
                    <Link
                      key={event.id}
                      to="/events/$eventId"
                      params={{ eventId: event.slug }}
                      className="block rounded-lg border border-[var(--line)] bg-[var(--header-bg)] px-2.5 py-2 transition hover:-translate-y-0.5 hover:border-[var(--cg-accent)] hover:bg-white"
                    >
                      <span className="block truncate text-[0.8rem] font-extrabold text-[var(--sea-ink)]">
                        {event.title}
                      </span>
                      <span className="mt-1 block text-[0.7rem] font-semibold text-[var(--sea-ink-soft)]">
                        {formatEventTimeRange(event)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )),
          )}
        </div>
      </div>
    </section>
  )
}

export function EventsPage({ events }: EventsPageProps) {
  const upcomingEvents = useMemo(
    () => events.filter((event) => isUpcomingEvent(event)),
    [events],
  )
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const currentMonthIndex = currentDate.getMonth()
  const nextMonthDate = new Date(currentYear, currentMonthIndex + 1, 1)
  const displayEvents = useMemo(() => {
    const filtered = upcomingEvents.filter((event) => {
      const eventDate = new Date(event.startsAt)
      return (
        isSameMonth(eventDate, currentYear, currentMonthIndex) ||
        isSameMonth(
          eventDate,
          nextMonthDate.getFullYear(),
          nextMonthDate.getMonth(),
        )
      )
    })

    const upcomingWindow = filtered.length > 0 ? filtered : upcomingEvents
    return upcomingWindow.slice(0, MAX_UPCOMING_EVENTS)
  }, [currentMonthIndex, currentYear, nextMonthDate, upcomingEvents])
  const initialMonth = startOfMonth(currentDate)
  const [currentMonth, setCurrentMonth] = useState(initialMonth)
  const calendarYear = currentMonth.getFullYear()
  const calendarMonthIndex = currentMonth.getMonth()
  const calendarEvents = useMemo(() => {
    return events.filter((event) => {
      const eventDate = new Date(event.startsAt)
      return isSameMonth(eventDate, calendarYear, calendarMonthIndex)
    })
  }, [calendarMonthIndex, calendarYear, events])

  return (
    <main className="pb-24 pt-8">
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-extrabold uppercase tracking-[0.18em] text-[var(--cg-accent)]">
              Events
            </p>
            <h1 className="mt-3 display-title text-4xl font-extrabold tracking-tight text-[var(--sea-ink)] sm:text-5xl">
              Community events
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-[var(--sea-ink-soft)]">
              View upcoming events for this month and next month.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-3 rounded-2xl border border-[var(--line)] bg-white px-6 py-4 text-sm font-bold text-[var(--sea-ink-soft)] shadow-sm">
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[var(--cg-accent)]" />
              {displayEvents.length} upcoming
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--cg-accent)]" />
              {events.length} total listed
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[var(--cg-accent)]" />
              {new Set(events.map((event) => event.location)).size} locations
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="display-title text-3xl font-extrabold tracking-tight text-[var(--sea-ink)]">
              Upcoming Events
            </h2>{' '}
          </div>
        </div>

        {displayEvents.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-[var(--line)] bg-white px-6 py-16 text-center">
            <h3 className="text-xl font-extrabold text-[var(--sea-ink)]">
              No upcoming events yet
            </h3>
            <p className="mt-3 text-sm text-[var(--sea-ink-soft)]">
              When events are added in the database, they will appear here
              automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-white">
            {displayEvents.map((event) => (
              <Link
                key={event.id}
                to="/events/$eventId"
                params={{ eventId: event.slug }}
                className="block border-b border-[var(--line)] px-5 py-5 transition hover:bg-[var(--header-bg)] last:border-b-0 sm:px-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="sm:w-40 sm:flex-none">
                    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--cg-accent)]">
                      {formatEventDate(event, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[var(--sea-ink-soft)]">
                      {formatEventTimeRange(event)}
                    </p>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-extrabold text-[var(--sea-ink)]">
                      {event.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--sea-ink-soft)]">
                      {event.location}
                      {event.host ? ` · ${event.host}` : ''}
                    </p>
                    {event.summary ? (
                      <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--sea-ink-soft)]">
                        {event.summary}
                      </p>
                    ) : null}
                  </div>

                  <div className="sm:flex-none">
                    <span className="inline-flex rounded-full border border-[var(--line)] px-2.5 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-[var(--sea-ink-soft)]">
                      {event.category}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <EventCalendar
          currentMonth={currentMonth}
          minimumMonth={initialMonth}
          events={calendarEvents}
          onPrevMonth={() =>
            setCurrentMonth(
              (month) => new Date(month.getFullYear(), month.getMonth() - 1, 1),
            )
          }
          onNextMonth={() =>
            setCurrentMonth(
              (month) => new Date(month.getFullYear(), month.getMonth() + 1, 1),
            )
          }
        />
      </section>
    </main>
  )
}
