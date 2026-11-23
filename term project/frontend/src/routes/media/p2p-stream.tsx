import { createFileRoute } from '@tanstack/react-router'
import { P2PStream } from '#/components/media/P2PStream'

export const Route = createFileRoute('/media/p2p-stream')({
  component: P2PStream,
})
