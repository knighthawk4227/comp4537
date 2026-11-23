import { ClientOnly, Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import PdfViewer from '@/components/PdfViewer'
import { getIssues } from '@/lib/issues'

export const Route = createFileRoute('/archive/$issueNum')({
  loader: async ({ params }) => {
    const issues = await getIssues()
    return issues.find((item) => item.num === params.issueNum) ?? null
  },
  component: IssuePage,
})

function IssuePage() {
  const issue = Route.useLoaderData()

  if (!issue) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-16">
        <p className="text-neutral-600">Issue not found.</p>
        <Link to="/archive" className="font-semibold text-emerald-700">
          Back to archive
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex flex-col gap-1">
          <Link
            to="/archive"
            className="flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to archive
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-neutral-900">
            Common Ground {issue.num}
          </h1>
          <p className="text-sm text-neutral-500">{issue.date}</p>
        </div>

        <a
          href={issue.pdf}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open Common Ground ${issue.num} in new tab`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--sea-ink)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--cg-accent)] md:w-auto !text-white"
        >
          Open in New Tab <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      <div className="h-[85vh] min-h-[700px] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-inner">
        <ClientOnly
          fallback={
            <div className="flex h-full w-full items-center justify-center text-neutral-400">
              Loading PDF viewer...
            </div>
          }
        >
          <PdfViewer fileUrl={issue.pdf} />
        </ClientOnly>
      </div>

      {/* Mobile-only guidance */}
      <p className="lg:hidden mt-4 text-center text-xs text-neutral-500 italic">
        Tip: If the viewer is small, tap the "Open in New Tab" button above for
        the best reading experience.
      </p>
    </main>
  )
}
