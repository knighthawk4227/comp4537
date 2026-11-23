import { createFileRoute } from '@tanstack/react-router'
import { MediaIndex } from '#/components/media/MediaIndex'

export const Route = createFileRoute('/media/')({
  component: MediaIndex,
})
