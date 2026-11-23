import { describe, expect, it } from 'vitest'

type RouteModule = {
  Route?: unknown
}

const adminRouteModules = import.meta.glob<RouteModule>(
  '../routes/admin/**/*.{ts,tsx}',
  {
    eager: true,
  },
)
const mediaRouteModules = import.meta.glob<RouteModule>(
  '../routes/media/**/*.{ts,tsx}',
  {
    eager: true,
  },
)

describe('admin and media route boundaries', () => {
  it('keeps implementation helpers out of route directories', () => {
    expect(Object.keys(adminRouteModules).sort()).toEqual([
      '../routes/admin/index.tsx',
      '../routes/admin/publish.tsx',
    ])
    expect(Object.keys(mediaRouteModules).sort()).toEqual([
      '../routes/media/gallery.tsx',
      '../routes/media/index.tsx',
      '../routes/media/p2p-stream.tsx',
    ])
  })

  it('keeps every admin and media route module route-exportable', () => {
    const routeModules = {
      ...adminRouteModules,
      ...mediaRouteModules,
    }

    for (const [filePath, routeModule] of Object.entries(routeModules)) {
      expect(routeModule.Route, filePath).toBeDefined()
    }
  })
})
