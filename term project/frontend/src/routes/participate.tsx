import { createFileRoute } from '@tanstack/react-router'
import { Mail, Users, PenTool, MessageSquare } from 'lucide-react'

export const Route = createFileRoute('/participate')({
  component: Participate,
})

function Participate() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
      {/* Centered Header Block */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-9 pb-12 text-center">
        <h1 className="display-title text-4xl sm:text-5xl font-extrabold text-[var(--sea-ink)] tracking-tight mb-6">
          Get Involved
        </h1>
        <p className="text-lg text-[var(--sea-ink-soft)] max-w-2xl mx-auto leading-relaxed">
          Do you want to contribute to Common Ground? Whether you write, edit,
          or organize, there could be a place for you here.
        </p>
      </div>

      {/* The Three Pillars (Matches About page structure) */}
      <div className="grid sm:grid-cols-3 gap-6 mb-16">
        {[
          {
            icon: PenTool,
            title: 'Write',
            desc: 'Pitch a story idea or submit a draft piece for editorial review.',
          },
          {
            icon: MessageSquare,
            title: 'Edit',
            desc: 'Help sharpen and improve the clarity of submitted articles.',
          },
          {
            icon: Users,
            title: 'Community',
            desc: 'Join discussions, request to host events, or foster conversations.',
          },
        ].map(({ icon: IconComp, title, desc }) => (
          <div
            key={title}
            className="relative bg-white border border-border rounded-3xl p-6 shadow-sm flex flex-col gap-3 overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-3xl z-0" />
            <div className="relative z-10 h-10 w-10 rounded-xl bg-chip-bg border border-border flex items-center justify-center mb-1 mx-auto">
              <IconComp className="h-5 w-5 text-cg-accent" />
            </div>
            <h3 className="relative z-10 font-sans font-bold text-sea-ink text-lg text-center">
              {title}
            </h3>
            <p className="relative z-10 text-sm text-sea-ink-soft leading-relaxed text-center">
              {desc}
            </p>
          </div>
        ))}
      </div>

      {/* The Form Container */}
      <div className="relative max-w-2xl mx-auto bg-chip-bg border border-border rounded-3xl p-8 sm:p-10 shadow-sm overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-3xl z-0" />
        <div className="relative z-10 flex flex-col items-center gap-6 mb-8 border-b border-border/50 pb-6 text-center">
          <div className="h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center flex-shrink-0">
            <Mail className="h-6 w-6 text-cg-accent" />
          </div>
          <div>
            <h2 className="font-sans text-2xl font-bold text-sea-ink mb-4">
              Drop us a line
            </h2>
            <a
              href="mailto:joseph@commonground.ca"
              className="text-lg font-semibold text-sea-ink hover:text-cg-accent transition"
            >
              joseph@commonground.ca
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
