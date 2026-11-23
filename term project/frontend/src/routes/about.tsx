import { createFileRoute } from '@tanstack/react-router'
import { MapPin, Mail, Phone, BookOpen } from 'lucide-react'

export const Route = createFileRoute('/about')({
  component: About,
})

function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 pt-9 pb-12 text-center">
        <h1 className="display-title text-4xl sm:text-5xl font-extrabold text-[var(--sea-ink)] tracking-tight mb-6">
          About Common Ground
        </h1>
        <p className="text-lg text-[var(--sea-ink-soft)] max-w-2xl mx-auto leading-relaxed">
          100% Canadian-owned and independent. We have been serving the
          community with news on health, peace, and justice since 1982.
        </p>
      </div>

      <div className="grid md:grid-cols-12 gap-8 mb-16">
        {/* Left Column: */}
        <div className="md:col-span-7 relative bg-chip-bg border border-border rounded-3xl p-8 sm:p-10 shadow-sm overflow-hidden">
          <h2 className="relative z-10 text-2xl font-bold text-sea-ink mb-6 flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-cg-accent" />
            Our Publication
          </h2>
          <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-[2rem] z-0" />
          <div className="relative z-10 space-y-4 text-sea-ink-soft leading-relaxed flex flex-col md:flex-row md:items-start md:gap-8">
            <div className="flex-1 space-y-4">
              <p>
                Common Ground is Western Canada's biggest and best-loved monthly
                magazine dedicated to health, wellness, ecology, and personal
                growth.
              </p>
              <p>
                For over 40 years, we have distributed millions of free copies
                without the influence of corporate sponsors or paywalls. We are
                committed to pushing back against the massive issues of our
                time—from environmental destruction to inequality—and developing
                real, community-driven solutions.
              </p>
            </div>

            <div className="md:w-1/3 flex-shrink-0 mt-6 md:mt-0 md:pl-6 border-l border-border/50 flex flex-col items-center md:items-start">
              <img
                src="/first_article.png"
                alt="Common Ground First Issue, 1982"
                className="block w-full max-w-[200px] md:max-w-full mx-auto md:mx-0 rounded-lg border border-border shadow-md"
              />
              <p className="text-xs font-medium text-cg-accent mt-3 text-center md:text-left italic">
                75h Anniversary of Nuremberg Code, 2022
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 flex justify-center items-start pt-2">
          <div className="w-80 relative bg-[var(--chip-bg)] border border-[var(--line)] flex flex-col items-center justify-center gap-4 text-center rounded-[2rem] p-8 shadow-sm overflow-hidden">
            {/* Blue Background Bar */}
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-[2rem] z-0" />
            <div className="relative z-10 w-28 h-28 rounded-full border-4 border-[var(--chip-bg)] overflow-hidden bg-slate-200 shadow-md">
              <img
                src="/joseph_portrait.jpg"
                alt="Joseph Roberts"
                className="w-full h-full object-cover"
              />
            </div>

            {/* Text Content */}
            <div className="relative z-10">
              <span className="block text-2xl font-bold text-[var(--sea-ink)]">
                Joseph Roberts
              </span>
              <p className="text-sm font-semibold text-[var(--cg-accent)] uppercase tracking-wider mt-1">
                Publisher & Founder
              </p>
            </div>

            {/* Description */}
            <p className="relative z-10 px-2 text-sm text-[var(--sea-ink-soft)]">
              Serving the community with news on health, peace, and justice.
            </p>
          </div>
        </div>
      </div>

      {/* Contact Section */}
      <div className="border-t border-border pt-12">
        <h2 className="font-sans text-2xl font-bold text-center text-sea-ink mb-10">
          Contact Us
        </h2>

        <div className="grid sm:grid-cols-3 gap-6">
          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <MapPin className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2">
                Mailing Address
              </p>
              <p className="text-sm text-sea-ink-soft leading-relaxed">
                3152 West 8th Ave
                <br />
                Vancouver, BC V6K 2C3
              </p>
            </div>
          </div>

          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <Phone className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2 ">
                Phone
              </p>
              <p className="text-sm text-sea-ink-soft leading-relaxed">
                672 762-5432
              </p>
            </div>
          </div>

          <div className="relative rounded-2xl border border-border bg-chip-bg p-6 flex flex-col gap-4 text-center items-center overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-[var(--sea-ink)] rounded-t-2xl z-0" />
            <div className="relative z-10 h-12 w-12 rounded-full bg-white border border-border flex items-center justify-center">
              <Mail className="h-6 w-6 text-cg-accent" />
            </div>
            <div className="relative z-10">
              <p className="font-sans font-bold text-sea-ink text-lg mb-2">
                Email
              </p>
              <p className="text-sm text-sea-ink-soft leading-relaxed">
                joseph@commonground.ca
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
