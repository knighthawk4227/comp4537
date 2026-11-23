import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/events')({
  component: EventsRoute,
})

function EventsRoute() {
  return <Outlet />
}
