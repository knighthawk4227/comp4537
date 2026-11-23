// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDashboard } from '../components/admin/AdminDashboard'

const apiMocks = vi.hoisted(() => ({
  articleTagsFromArticles: vi.fn(),
  deleteModerationArticle: vi.fn(),
  getLiveStream: vi.fn(),
  listModerationArticles: vi.fn(),
  updateLiveStream: vi.fn(),
}))

const issuesMocks = vi.hoisted(() => ({
  getIssues: vi.fn(),
}))

vi.mock('#/lib/issues', () => ({
  getIssues: issuesMocks.getIssues,
}))

vi.mock('../components/admin/api', () => apiMocks)

vi.mock('../components/admin/ArticleOverlay', () => ({
  ArticleDetailOverlay: () => null,
  ArticleOverlay: () => null,
}))

vi.mock('../components/admin/ArticleSections', () => ({
  PendingArticlesSection: ({ isLoading }: { isLoading: boolean }) => (
    <div>{isLoading ? 'Loading article stub' : 'Article stub'}</div>
  ),
}))

vi.mock('../components/admin/CalendarSection', () => ({
  CalendarSection: () => <div>Calendar stub</div>,
}))

vi.mock('../components/admin/ManagementSections', async (importOriginal) => {
  const actual = await importOriginal()

  return {
    ...actual,
    ArchiveManagementSection: ({ isLoading }: { isLoading: boolean }) => (
      <div>{isLoading ? 'Loading archive stub' : 'Archive stub'}</div>
    ),
    CommunityEventsSection: () => <div>Events stub</div>,
    SiteStatisticsSection: () => <div>Stats stub</div>,
    TagManagerSection: ({ isLoading }: { isLoading: boolean }) => (
      <div>{isLoading ? 'Loading tag stub' : 'Tag stub'}</div>
    ),
    UserAccountsSection: () => <div>Users stub</div>,
  }
})

describe('AdminDashboard live stream controls', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    apiMocks.articleTagsFromArticles.mockReturnValue([])
    apiMocks.listModerationArticles.mockResolvedValue([])
    issuesMocks.getIssues.mockResolvedValue([])
    apiMocks.getLiveStream.mockResolvedValue({
      id: 1,
      isLive: true,
      streamUrl: 'https://www.youtube.com/watch?v=current',
      title: 'Community town hall',
      description: 'Latest live update',
    })
    apiMocks.updateLiveStream.mockImplementation(async (input) => ({
      id: 1,
      ...input,
    }))
  })

  it('loads live stream state and stops with the current field values', async () => {
    render(<AdminDashboard />)

    await waitFor(() => expect(apiMocks.getLiveStream).toHaveBeenCalledOnce())

    expect(await screen.findByDisplayValue('Community town hall')).toBeTruthy()
    expect(screen.getByDisplayValue('Latest live update')).toBeTruthy()
    expect(
      screen.getByDisplayValue('https://www.youtube.com/watch?v=current'),
    ).toBeTruthy()
    expect(screen.getByText('Live')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Updated town hall' },
    })
    fireEvent.click(screen.getByRole('button', { name: /stop live/i }))

    await waitFor(() =>
      expect(apiMocks.updateLiveStream).toHaveBeenCalledWith({
        isLive: false,
        streamUrl: 'https://www.youtube.com/watch?v=current',
        title: 'Updated town hall',
        description: 'Latest live update',
      }),
    )
    expect(await screen.findByText('Offline')).toBeTruthy()
  })
})
