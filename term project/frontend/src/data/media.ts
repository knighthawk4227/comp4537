export type MediaAsset = {
  id: string
  type: 'image' | 'video'
  name: string
  description: string
  date: string
  location: string
  author: string
  size: string
  dimensions: string
  duration?: string
  src: string
  poster?: string
  tags: Array<string>
}

export const mediaAssets: Array<MediaAsset> = [
  {
    id: 'spring-market-opening',
    type: 'image',
    name: 'Spring Market Opening',
    description:
      'Vendors setting up the first outdoor market of the season along the community plaza.',
    date: '2026-05-06',
    location: 'Cedar Plaza',
    author: 'Maya Lin',
    size: '3.8 MB',
    dimensions: '2400 x 1600',
    src: 'https://images.unsplash.com/photo-1665315302321-46989ca7829a?q=80&w=1600&auto=format&fit=crop',
    tags: ['Market', 'Community', 'Morning'],
  },
  {
    id: 'park-concert-recap',
    type: 'video',
    name: 'Park Concert Recap',
    description:
      'A short field clip from the evening concert hosted near the central lawn.',
    date: '2026-05-05',
    location: 'Harbor Park',
    author: 'Asa Anderson',
    size: '18.4 MB',
    dimensions: '1920 x 1080',
    duration: '0:15',
    src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    poster:
      'https://images.unsplash.com/photo-1563841930606-67e2bce48b78?q=80&w=1600&auto=format&fit=crop',
    tags: ['Video', 'Concert', 'Recap'],
  },
  {
    id: 'rooftop-garden-tour',
    type: 'image',
    name: 'Rooftop Garden Tour',
    description:
      'Raised beds, pollinator boxes, and shared seating from the neighborhood rooftop tour.',
    date: '2026-05-03',
    location: 'East Block Cooperative',
    author: 'Alex Rivera',
    size: '5.1 MB',
    dimensions: '2600 x 1733',
    src: 'https://images.unsplash.com/photo-1494380963178-7e05eb8fe22c?q=80&w=1600&auto=format&fit=crop',
    tags: ['Garden', 'Rooftop', 'Tour'],
  },
  {
    id: 'greenbelt-walkthrough',
    type: 'image',
    name: 'Greenbelt Walkthrough',
    description:
      'Trail signage and canopy coverage documented during the Saturday stewardship walk.',
    date: '2026-05-01',
    location: 'North Greenbelt',
    author: 'Marcus Cole',
    size: '4.6 MB',
    dimensions: '2500 x 1667',
    src: 'https://images.unsplash.com/photo-1654626559215-953c5c791037?q=80&w=1600&auto=format&fit=crop',
    tags: ['Greenbelt', 'Stewardship', 'Trail'],
  },
  {
    id: 'shared-space-interviews',
    type: 'video',
    name: 'Shared Space Interviews',
    description:
      'Street-level interview excerpts about seating, shade, and safer crossings.',
    date: '2026-04-28',
    location: 'Ridgeway Commons',
    author: 'Elena Rossi',
    size: '22.7 MB',
    dimensions: '1920 x 1080',
    duration: '0:15',
    src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    poster:
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=1600&auto=format&fit=crop',
    tags: ['Interview', 'Street note', 'Shared space'],
  },
  {
    id: 'coffee-cupping-table',
    type: 'image',
    name: 'Coffee Cupping Table',
    description:
      'Local roasters comparing sample notes before the Coffee with a Cause tasting.',
    date: '2026-04-26',
    location: 'Commons Hall',
    author: 'Maya Lin',
    size: '3.1 MB',
    dimensions: '2200 x 1467',
    src: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=1600&auto=format&fit=crop',
    tags: ['Coffee', 'Tasting', 'Local'],
  },
]
