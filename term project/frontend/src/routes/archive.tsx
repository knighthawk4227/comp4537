import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/archive')({
  component: ArchiveLayout,
})

function ArchiveLayout() {
  return <Outlet />
}
