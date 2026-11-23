import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  Check,
  Clipboard,
  Copy,
  Radio,
  RefreshCcw,
  Send,
  Video,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Textarea } from '#/components/ui/textarea'

type SignalPayload = {
  description?: RTCSessionDescriptionInit | null
  candidates?: Array<RTCIceCandidateInit>
}

export function P2PStream() {
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const localCandidatesRef = useRef<Array<RTCIceCandidateInit>>([])

  const [status, setStatus] = useState('Demo')
  const [localSignal, setLocalSignal] = useState('')
  const [remoteSignal, setRemoteSignal] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle')
  const [isStarted, setIsStarted] = useState(false)

  useEffect(() => {
    return () => {
      teardown()
    }
  }, [])

  function refreshLocalSignal() {
    const peer = peerRef.current
    const payload: SignalPayload = {
      description: peer?.localDescription?.toJSON() ?? null,
      candidates: localCandidatesRef.current,
    }

    setLocalSignal(JSON.stringify(payload, null, 2))
  }

  function createPeer(shouldCreateDataChannel = false) {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    })

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        localCandidatesRef.current = [
          ...localCandidatesRef.current,
          event.candidate.toJSON(),
        ]
      }
      refreshLocalSignal()
    }

    peer.onconnectionstatechange = () => {
      setStatus(`Connection state: ${peer.connectionState}`)
    }

    peer.ontrack = (event) => {
      const [stream] = event.streams
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream
      }
    }

    peer.ondatachannel = (event) => {
      event.channel.onopen = () => {
        event.channel.send('Common Ground media stream connected.')
      }
    }

    if (shouldCreateDataChannel) {
      peer.createDataChannel('common-ground-media')
    }

    peerRef.current = peer
    return peer
  }

  function ensurePeer(shouldCreateDataChannel = false) {
    return peerRef.current ?? createPeer(shouldCreateDataChannel)
  }

  async function attachLocalMedia(peer: RTCPeerConnection) {
    if (localStreamRef.current) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      })
      localStreamRef.current = stream
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream
      }
      stream.getTracks().forEach((track) => peer.addTrack(track, stream))
    } catch {
      setStatus(
        'Peer connection started, but camera or microphone access was not granted.',
      )
    }
  }

  async function startOffer() {
    if (typeof RTCPeerConnection === 'undefined') {
      setStatus('RTCPeerConnection is unavailable in this browser.')
      return
    }

    localCandidatesRef.current = []
    const peer = ensurePeer(true)
    setIsStarted(true)
    setStatus('Starting local media and creating an offer...')
    await attachLocalMedia(peer)

    const offer = await peer.createOffer()
    await peer.setLocalDescription(offer)
    refreshLocalSignal()
    setStatus(
      'Offer created. Copy the local signal after ICE candidates appear.',
    )
  }

  async function applyRemoteSignal() {
    if (!remoteSignal.trim()) {
      setStatus('Paste remote SDP and ICE JSON before applying.')
      return
    }

    try {
      const payload = JSON.parse(remoteSignal) as SignalPayload
      const peer = ensurePeer()
      setIsStarted(true)
      await attachLocalMedia(peer)

      if (payload.description) {
        await peer.setRemoteDescription(payload.description)

        if (payload.description.type === 'offer') {
          const answer = await peer.createAnswer()
          await peer.setLocalDescription(answer)
        }
      }

      for (const candidate of payload.candidates ?? []) {
        await peer.addIceCandidate(candidate)
      }

      refreshLocalSignal()
      setStatus(
        'Remote signal applied. Share your updated local signal if an answer was generated.',
      )
    } catch (error) {
      setStatus(
        error instanceof Error
          ? `Could not apply remote signal: ${error.message}`
          : 'Could not apply remote signal.',
      )
    }
  }

  async function copyLocalSignal() {
    if (!localSignal) {
      setStatus('Create or apply a signal before copying.')
      return
    }

    try {
      await navigator.clipboard.writeText(localSignal)
      setCopyState('copied')
      window.setTimeout(() => setCopyState('idle'), 1400)
    } catch {
      setStatus(
        'Clipboard permission failed. Select and copy the local signal manually.',
      )
    }
  }

  function teardown() {
    localStreamRef.current?.getTracks().forEach((track) => track.stop())
    peerRef.current?.close()
    peerRef.current = null
    localStreamRef.current = null
    localCandidatesRef.current = []
    if (localVideoRef.current) localVideoRef.current.srcObject = null
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
    setIsStarted(false)
    setLocalSignal('')
    setRemoteSignal('')
    setStatus('Demo')
  }

  return (
    <main className="page-wrap px-4 pb-16 pt-12">
      <section className="island-shell rise-in rounded-[2rem] p-6 sm:p-10">
        <p className="island-kicker mb-3">P2P stream lab</p>
        <div className="grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-end">
          <div>
            <h1 className="display-title text-4xl font-bold leading-tight text-[var(--sea-ink)] sm:text-5xl">
              Manual signaling.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-[var(--sea-ink-soft)]">
              For p2p, copy paste your SDP/ICE payload.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--chip-bg)] p-4 text-sm font-semibold text-[var(--sea-ink)]">
            <div className="flex items-center gap-3">
              <Radio className="h-5 w-5 text-[var(--lagoon-deep)]" />
              <span>{status}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="feature-card overflow-hidden rounded-2xl border border-[var(--line)]">
          <div className="border-b border-[var(--line)] p-5">
            <h2 className="display-title text-2xl font-bold text-[var(--sea-ink)]">
              Stream preview
            </h2>
          </div>
          <div className="grid gap-4 p-5 sm:grid-rows-2">
            <VideoPane title="Local camera" refEl={localVideoRef} muted />
            <VideoPane title="Remote stream" refEl={remoteVideoRef} />
          </div>
          <div className="flex flex-wrap gap-3 border-t border-[var(--line)] p-5">
            <Button
              type="button"
              onClick={startOffer}
              className="rounded-xl bg-[var(--sea-ink)] px-5 py-2 text-sm font-bold text-white hover:opacity-90"
            >
              <Video className="h-4 w-4" />
              {isStarted ? 'Create new offer' : 'Start stream'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={teardown}
              className="rounded-xl border-[var(--line)] bg-transparent text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              <RefreshCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>

        <div className="feature-card rounded-2xl border border-[var(--line)] p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="island-kicker mb-2">Local signal</p>
              <h2 className="display-title text-2xl font-bold text-[var(--sea-ink)]">
                Copy this payload
              </h2>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={copyLocalSignal}
              className="rounded-xl border-[var(--line)] bg-[var(--header-bg)] text-[var(--sea-ink)] hover:bg-[var(--link-bg-hover)]"
            >
              {copyState === 'copied' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copyState === 'copied' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <Textarea
            readOnly
            value={localSignal}
            placeholder="Your local SDP and ICE candidates will appear here after starting the stream."
            className="mt-5 min-h-72 resize-y rounded-2xl border-[var(--line)] bg-[var(--surface-strong)] font-mono text-xs text-[var(--sea-ink)]"
          />
        </div>
      </section>

      <section className="feature-card mt-6 rounded-2xl border border-[var(--line)] p-5">
        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div>
            <p className="island-kicker mb-2">Remote signal</p>
            <h2 className="display-title text-2xl font-bold text-[var(--sea-ink)]">
              Paste their payload
            </h2>
            <p className="mt-3 text-sm leading-7 text-[var(--sea-ink-soft)]">
              Browser A starts and sends its local payload to Browser B. Browser
              B pastes it, applies it, then sends the generated answer payload
              back for Browser A to apply.
            </p>
            <Button
              type="button"
              onClick={applyRemoteSignal}
              className="mt-5 rounded-xl bg-[var(--sea-ink)] px-5 py-2 text-sm font-bold text-white hover:opacity-90"
            >
              <Send className="h-4 w-4" />
              Apply remote signal
            </Button>
          </div>

          <div>
            <Textarea
              value={remoteSignal}
              onChange={(event) => setRemoteSignal(event.target.value)}
              placeholder='Paste JSON like {"description":{"type":"offer","sdp":"..."},"candidates":[...]}'
              className="min-h-72 resize-y rounded-2xl border-[var(--line)] bg-[var(--surface-strong)] font-mono text-xs text-[var(--sea-ink)]"
            />
            <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-[var(--sea-ink-soft)]">
              <Clipboard className="h-4 w-4 text-[var(--lagoon-deep)]" />
              Signaling is intentionally manual for this demo.
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function VideoPane({
  title,
  refEl,
  muted = false,
}: {
  title: string
  refEl: RefObject<HTMLVideoElement | null>
  muted?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-black">
      <div className="flex items-center justify-between bg-[var(--surface-strong)] px-4 py-3 text-sm font-bold text-[var(--sea-ink)]">
        <span>{title}</span>
        <Video className="h-4 w-4 text-[var(--lagoon-deep)]" />
      </div>
      <video
        ref={refEl}
        autoPlay
        playsInline
        muted={muted}
        className="aspect-video w-full bg-black object-cover"
      />
    </div>
  )
}
