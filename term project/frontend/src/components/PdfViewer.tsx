import { useRef, useState, useEffect } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import workerSrc from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

type PdfViewerProps = {
  fileUrl: string
}

export default function PdfViewer({ fileUrl }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [pageInput, setPageInput] = useState('1')
  const [scale, setScale] = useState(1.1)
  const [showThumbnails, setShowThumbnails] = useState(true)

  const scrollContainerRef = useRef<HTMLDivElement | null>(null)

  function scrollToPage(page: number) {
    if (!numPages || !scrollContainerRef.current || Number.isNaN(page)) return

    const nextPage = Math.min(Math.max(page, 1), numPages)
    const pageElement = document.getElementById(`pdf-page-${nextPage}`)

    if (!pageElement) return

    setPageNumber(nextPage)
    setPageInput(String(nextPage))

    scrollContainerRef.current.scrollTo({
      top: pageElement.offsetTop - scrollContainerRef.current.offsetTop,
      behavior: 'smooth',
    })
  }

  function handleScroll() {
    const container = scrollContainerRef.current
    if (!container || !numPages) return

    let closestPage = 1
    let closestDistance = Number.POSITIVE_INFINITY

    for (let page = 1; page <= numPages; page++) {
      const pageElement = document.getElementById(`pdf-page-${page}`)
      if (!pageElement) continue
      const distance = Math.abs(
        pageElement.offsetTop - container.offsetTop - container.scrollTop,
      )
      if (distance < closestDistance) {
        closestDistance = distance
        closestPage = page
      }
    }
    setPageNumber(closestPage)
    setPageInput(String(closestPage))
  }
  useEffect(() => {
    if (typeof window === 'undefined') return
    setShowThumbnails(window.innerWidth >= 768)
  }, [])
  return (
    <div className="flex h-[75vh] md:h-[90vh] overflow-hidden rounded-2xl shadow-lg bg-transparent font-sans text-neutral-900">
      {showThumbnails && (
        <aside className="hidden md:block w-40 overflow-y-auto border-r border-neutral-200 bg-white p-3">
          <p className="mb-3 text-sm font-semibold text-neutral-700">Pages</p>

          <Document file={fileUrl}>
            <div className="space-y-3">
              {Array.from(new Array(numPages ?? 0), (_, index) => {
                const page = index + 1

                return (
                  <button
                    key={page}
                    onClick={() => scrollToPage(page)}
                    className={`w-full rounded-lg border p-2 text-left text-xs ${
                      page === pageNumber
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-neutral-200 bg-white'
                    }`}
                  >
                    <Page
                      pageNumber={page}
                      width={100}
                      renderTextLayer={false}
                      renderAnnotationLayer={false}
                    />

                    <span className="mt-1 block text-center">{page}</span>
                  </button>
                )
              })}
            </div>
          </Document>
        </aside>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowThumbnails((value) => !value)}
              className="rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm font-semibold"
            >
              {showThumbnails ? 'Hide thumbnails' : 'Show thumbnails'}
            </button>

            <button
              onClick={() => scrollToPage(pageNumber - 1)}
              disabled={pageNumber <= 1}
              className="rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm font-semibold disabled:opacity-40"
            >
              Previous
            </button>

            <form
              onSubmit={(event) => {
                event.preventDefault()
                scrollToPage(Number(pageInput))
              }}
              className="flex items-center gap-2 text-sm text-neutral-700"
            >
              <span>Page</span>

              <input
                value={pageInput}
                onChange={(event) => setPageInput(event.target.value)}
                onBlur={() => scrollToPage(Number(pageInput))}
                className="w-12 sm:w-16 rounded-lg border px-2 py-1 text-center text-sm"
                inputMode="numeric"
              />

              <span>of {numPages ?? '?'}</span>
            </form>

            <button
              onClick={() => scrollToPage(pageNumber + 1)}
              disabled={numPages !== null && pageNumber >= numPages}
              className="rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm font-semibold disabled:opacity-40"
            >
              Next
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setScale((value) => Math.max(0.6, value - 0.1))}
              className="rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm font-semibold"
            >
              -
            </button>

            <span className="w-12 text-center text-sm text-neutral-700">
              {Math.round(scale * 100)}%
            </span>

            <button
              onClick={() => setScale((value) => Math.min(2.5, value + 0.1))}
              className="rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm font-semibold"
            >
              +
            </button>

            {/* Open-in-new-tab handled by page route; removed duplicate button for clarity */}
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-auto p-4 sm:p-6"
        >
          <Document
            file={fileUrl}
            onLoadSuccess={({ numPages: loadedPages }) => {
              setNumPages(loadedPages)
              setPageNumber(1)
              setPageInput('1')
            }}
            loading={
              <div className="flex h-full items-center justify-center text-neutral-500">
                Loading PDF...
              </div>
            }
            error={<div className="text-red-600">Failed to load PDF.</div>}
          >
            <div className="flex flex-col items-center gap-8">
              {Array.from(new Array(numPages ?? 0), (_, index) => {
                const page = index + 1

                return (
                  <div
                    key={page}
                    id={`pdf-page-${page}`}
                    className="rounded-lg shadow-md"
                  >
                    <Page
                      pageNumber={page}
                      scale={scale}
                      renderTextLayer
                      renderAnnotationLayer
                    />
                  </div>
                )
              })}
            </div>
          </Document>
        </div>
      </section>
    </div>
  )
}
