import { createFileRoute } from '@tanstack/react-router'
import { BASE_URL } from '#/lib/api'
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { isAdmin } from '#/lib/admin'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Globe, ImagePlus, Loader2, FileText } from 'lucide-react'
import { CATEGORIES } from '#/data/categories'

const toast = {
  success: (msg: string) => window.alert(msg),
  error: (msg: string) => window.alert(msg),
}

export const Route = createFileRoute('/admin/publish')({
  component: PublishArticle,
})

function PublishArticle() {
  if (!isAdmin()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="mb-2 text-2xl font-bold text-red-600">Access denied</h1>
        <p>You must be an admin to publish articles.</p>
      </div>
    )
  }

  const [uploadingImage, setUploadingImage] = useState(false)
  const [articleFile, setArticleFile] = useState<File | null>(null)

  const [form, setForm] = useState({
    title: '',
    author: '',
    subtitle: '',
    category: '',
    cover_image: '',
    cover_image_id: 0,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleUpdate = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)

    const formData = new FormData()
    formData.append('image', file)

    try {
      const response = await fetch(`${BASE_URL}/api/media/images`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || 'Upload failed')
        return
      }

      setForm((prev) => ({
        ...prev,
        cover_image: data.url,
        cover_image_id: data.mediaID,
      }))

      toast.success('Image uploaded!')
    } catch {
      toast.error('Could not reach the server')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleArticleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/rtf',
      'text/rtf',
    ]

    const allowedExtensions = ['.docx', '.rtf']
    const fileName = file.name.toLowerCase()

    const hasAllowedType = allowedTypes.includes(file.type)
    const hasAllowedExtension = allowedExtensions.some((ext) =>
      fileName.endsWith(ext),
    )

    if (!hasAllowedType && !hasAllowedExtension) {
      setArticleFile(null)
      setErrors((prev) => ({
        ...prev,
        articleFile: 'Only .docx and .rtf files are allowed.',
      }))
      return
    }

    setArticleFile(file)

    setErrors((prev) => {
      const next = { ...prev }
      delete next.articleFile
      return next
    })
  }

  const validateAll = () => {
    const newErrors: Record<string, string> = {}

    if (!form.title.trim()) newErrors.title = 'Title is required.'
    if (!form.author.trim()) newErrors.author = 'Author is required.'
    if (!form.subtitle.trim()) newErrors.subtitle = 'Subtitle is required.'
    if (!form.cover_image) {
      newErrors.cover_image = 'Please upload a cover image.'
    }
    if (!form.category) newErrors.category = 'Please select a category.'
    if (!articleFile) {
      newErrors.articleFile = 'Please upload a .docx or .rtf article file.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handlePublish = async () => {
    const ok = validateAll()
    if (!ok) {
      toast.error('Please fix the highlighted errors before publishing.')
      return
    }

    if (!articleFile) return

    const formData = new FormData()
    formData.append('title', form.title)
    formData.append('author', form.author)
    formData.append('description', form.subtitle)
    formData.append('category', form.category)
    formData.append('cover_image_id', String(form.cover_image_id))
    formData.append('article_file', articleFile)

    try {
      const response = await fetch(`${BASE_URL}/api/admin/articles/publish`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || 'The server rejected the article.')
        return
      }

      toast.success('Article published!')
      window.location.href = '/admin'
    } catch {
      toast.error('The connection is dead.')
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 font-serif text-2xl font-bold text-[var(--sea-ink)] sm:text-3xl">
        Publish an article
      </h1>

      <p className="mb-8 text-sm text-[var(--sea-ink-soft)]">
        Admin-only publishing. Upload a finished .docx or .rtf file.
      </p>

      <div className="space-y-6">
        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--sea-ink)]">
            Cover Image
          </label>

          {form.cover_image ? (
            <div className="relative mb-2 aspect-[16/9] overflow-hidden rounded-xl border border-[var(--line)]">
              <img
                src={form.cover_image}
                alt="Cover"
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    cover_image: '',
                    cover_image_id: 0,
                  }))
                }
                className="absolute right-3 top-3 rounded-lg border border-[var(--line)] bg-[var(--header-bg)]/90 px-3 py-1.5 text-xs font-medium text-[var(--sea-ink)] backdrop-blur-sm transition hover:bg-[var(--link-bg-hover)]"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="flex h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--line)] transition hover:bg-[var(--link-bg-hover)]">
              {uploadingImage ? (
                <Loader2 className="h-6 w-6 animate-spin text-[var(--sea-ink-soft)]" />
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 text-[var(--sea-ink-soft)]" />
                  <span className="text-sm text-[var(--sea-ink-soft)]">
                    Click to upload cover image
                  </span>
                </>
              )}

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
          )}

          {errors.cover_image && (
            <p className="mt-1 text-sm text-red-600">{errors.cover_image}</p>
          )}
        </div>

        <div>
          <Input
            placeholder="Article title..."
            value={form.title}
            onChange={(e) => handleUpdate('title', e.target.value)}
            className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-3 font-serif text-2xl font-bold text-[var(--sea-ink)] placeholder:text-[var(--sea-ink-soft)]/50 focus-visible:ring-0"
          />

          {errors.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title}</p>
          )}
        </div>

        <div>
          <Input
            placeholder="Author name..."
            value={form.author}
            onChange={(e) => handleUpdate('author', e.target.value)}
            className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-2 text-lg text-[var(--sea-ink)] placeholder:text-[var(--sea-ink-soft)]/40 focus-visible:ring-0"
          />

          {errors.author && (
            <p className="mt-1 text-sm text-red-600">{errors.author}</p>
          )}
        </div>

        <div>
          <Input
            placeholder="A brief subtitle or description..."
            value={form.subtitle}
            onChange={(e) => handleUpdate('subtitle', e.target.value)}
            className="rounded-none border-0 border-b border-[var(--line)] bg-transparent px-0 py-2 text-lg text-[var(--sea-ink-soft)] placeholder:text-[var(--sea-ink-soft)]/40 focus-visible:ring-0"
          />

          {errors.subtitle && (
            <p className="mt-1 text-sm text-red-600">{errors.subtitle}</p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--sea-ink)]">
            Category
          </label>

          <Select
            value={form.category}
            onValueChange={(v) => handleUpdate('category', v)}
          >
            <SelectTrigger className="rounded-xl border-[var(--line)] bg-transparent text-[var(--sea-ink)]">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>

            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {errors.category && (
            <p className="mt-1 text-sm text-red-600">{errors.category}</p>
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-[var(--sea-ink)]">
            Article File
          </label>

          <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-[var(--line)] p-6 text-center transition hover:bg-[var(--link-bg-hover)]">
            <FileText className="h-8 w-8 text-[var(--sea-ink-soft)]" />

            <div>
              <p className="text-sm font-medium text-[var(--sea-ink)]">
                {articleFile ? articleFile.name : 'Upload .docx or .rtf file'}
              </p>

              <p className="mt-1 text-xs text-[var(--sea-ink-soft)]">
                Only .docx and .rtf files are accepted.
              </p>
            </div>

            <input
              type="file"
              accept=".docx,.rtf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/rtf,text/rtf"
              className="hidden"
              onChange={handleArticleFileChange}
            />
          </label>

          {errors.articleFile && (
            <p className="mt-2 text-sm text-red-600">{errors.articleFile}</p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-4 sm:flex-row">
          <Button
            type="button"
            onClick={handlePublish}
            className="rounded-xl bg-[var(--sea-ink)] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all"
          >
            <Globe className="mr-2 h-4 w-4" />
            Publish
          </Button>
        </div>
      </div>
    </div>
  )
}
