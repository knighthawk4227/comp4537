import { createFileRoute } from '@tanstack/react-router'
import { ExternalLink, Globe, PlayCircle } from 'lucide-react'
import { TagBadge } from '#/components/ui/tag'

export const Route = createFileRoute('/best-of-web')({
  component: BestOfWeb,
})

const WEB_FAVES = [
  {
    name: 'Whitney Webb',
    category: 'Investigative Journalism',
    desc: "Author of 'One Nation Under Blackmail' and deep-dive investigative reporter.",
    url: 'https://unlimitedhangout.com/',
    type: 'website',
  },
  {
    name: 'Jeffery D. Sachs',
    category: 'Economics & Policy',
    desc: 'World-renowned economics professor, bestselling author, and global leader in sustainable development.',
    url: 'https://www.jeffsachs.org/',
    type: 'website',
  },
  {
    name: 'Gordon Edwards',
    category: 'Nuclear Policy',
    desc: 'President of the Canadian Coalition for Nuclear Responsibility. Essential reading on energy.',
    url: 'https://www.ccnr.org/essays_answers.html',
    type: 'website',
  },
  {
    name: 'Alan Cassels',
    category: 'Health & Science',
    desc: 'Pharmaceutical policy researcher and science writer tracking the medical industry.',
    url: 'https://muckrack.com/alan-cassels/articles',
    type: 'website',
  },
  {
    name: 'Geoff Olson',
    category: 'Commentary',
    desc: 'Insightful political and social commentary straight from his active Substack.',
    url: 'https://geoffolson.substack.com/',
    type: 'website',
  },
  {
    name: 'Chris Hedges',
    category: 'Journalism & Author',
    desc: 'Pulitzer Prize-winning journalist and author offering unflinching cultural critique.',
    url: 'https://chrishedges.substack.com/',
    type: 'website',
  },
  {
    name: 'Gerald Celente',
    category: 'Trend Forecasting',
    desc: 'Publisher of the Trends Journal, forecasting global economic and political shifts.',
    url: 'https://trendsjournal.com/',
    type: 'website',
  },
  {
    name: 'Anthony Freda',
    category: 'Illustration & Art',
    desc: 'Provocative, political, and editorial illustration art that challenges the narrative.',
    url: 'https://anthonyfreda.com/',
    type: 'website',
  },
  {
    name: 'Propaganda In Focus',
    category: 'Media Analysis',
    desc: 'A journal dedicated to analyzing propaganda and its impact on society and politics.',
    url: 'https://propagandainfocus.com/',
    type: 'website',
  },
]

// Handled Will Varley separately since Joseph gave us two specific YouTube links instead of a site
const FEATURED_MEDIA = {
  name: 'Will Varley',
  category: 'Music & Performance',
  desc: 'Incredible folk music and storytelling focusing on themes of war, society, and humanity.',
  links: [
    {
      title: 'King for a King',
      url: 'https://www.youtube.com/watch?v=CMxwqZVL9L4',
    },
    {
      title: 'Weddings and Wars',
      url: 'https://www.youtube.com/watch?v=jlAm40MvlcA',
    },
  ],
}

function BestOfWeb() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-15 sm:px-6 lg:px-8 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-9 py-8 text-center">
        <h1 className="display-title text-4xl sm:text-5xl font-extrabold text-[var(--sea-ink)] mb-6 tracking-tight">
          Websites Worth Watching
        </h1>
        <p className="text-lg text-[var(--sea-ink-soft)] max-w-2xl mx-auto leading-relaxed">
          A curated selection of the web's most vital independent voices,
          investigative journalists, and cultural critics.
        </p>
      </div>

      {/* The Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-12">
        {WEB_FAVES.map((item) => (
          <a
            key={item.name}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-[var(--line)] bg-white p-8 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:border-[var(--cg-accent)]/50"
          >
            <div className="flex items-start justify-between mb-4">
              <TagBadge size="xs" caps>
                {item.category}
              </TagBadge>
              <ExternalLink className="h-5 w-5 text-[var(--sea-ink-soft)] group-hover:text-[var(--cg-accent)] transition-colors" />
            </div>

            <h3 className="mb-3 text-2xl font-bold text-[var(--sea-ink)] group-hover:text-[var(--cg-accent)] transition-colors">
              {item.name}
            </h3>

            <p className="text-sm text-[var(--sea-ink-soft)] leading-relaxed mb-6 flex-1">
              {item.desc}
            </p>

            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--sea-ink-soft)] pt-4 border-t border-[var(--line)]">
              <Globe className="h-4 w-4" />
              <span className="truncate">{new URL(item.url).hostname}</span>
            </div>
          </a>
        ))}
      </div>

      {/* Featured Media (Will Varley's YouTube Links) */}
      <div className="mt-12 rounded-[2.5rem] bg-[var(--sea-ink)] p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/5 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-center justify-between">
          <div className="max-w-xl">
            <TagBadge variant="accent" size="xs" caps className="mb-4 w-fit">
              {FEATURED_MEDIA.category}
            </TagBadge>
            <h2 className="display-title text-3xl sm:text-4xl font-extrabold mb-4 text-white">
              {FEATURED_MEDIA.name}
            </h2>
            <p className="text-slate-300 mb-0">{FEATURED_MEDIA.desc}</p>
          </div>

          <div className="flex flex-col w-full md:w-auto gap-3 shrink-0">
            {FEATURED_MEDIA.links.map((link) => (
              <a
                key={link.title}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-2xl px-6 py-4 transition-all duration-300"
              >
                <PlayCircle className="h-6 w-6 text-[var(--cg-accent)] group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-white">{link.title}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
