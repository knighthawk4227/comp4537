import { createFileRoute } from '@tanstack/react-router'
import { GalleryPage } from '#/components/media/GalleryPage'

export const Route = createFileRoute('/media/gallery')({
  component: GalleryPage,
})
