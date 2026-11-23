import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useLocation,
  Link, // Added Link for the 404 page
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import Footer from '../components/Footer'
import Header from '../components/Header'

import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'

import PostHogProvider from '../integrations/posthog/provider'

import appCss from '../styles.css?url'

import type { QueryClient } from '@tanstack/react-query'
import { AuthProvider } from '#/context/AuthContext'

interface MyRouterContext {
  queryClient: QueryClient
}

const THEME_INIT_SCRIPT = `(function(){try{var root=document.documentElement;root.classList.remove('light','dark');root.classList.add('light');root.setAttribute('data-theme','light');root.style.colorScheme='light';}catch(e){}})();`

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Common Ground',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
      // Injected the Common Ground editorial fonts here so they load globally
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Anton&family=Merriweather:wght@300;400;700&family=Inter:wght@400;500;600;700&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,

  // The 404 Fallback component that stops TanStack from yelling at you
  notFoundComponent: () => {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-4 animate-in fade-in duration-500 mt-10">
        <h1 className="text-7xl sm:text-9xl font-display font-extrabold text-[var(--sea-ink)] mb-4 tracking-tight">
          404
        </h1>
        <p className="text-xl font-serif text-[var(--sea-ink-soft)] mb-8 max-w-md mx-auto leading-relaxed">
          We couldn't find the page you were looking for. It might have been
          moved, or it simply doesn't exist anymore.
        </p>
        <Link
          to="/"
          className="bg-[var(--cg-accent)] text-white px-8 py-3.5 rounded-xl font-bold hover:bg-red-700 hover:scale-105 transition-all shadow-sm"
        >
          Return to Front Page
        </Link>
      </div>
    )
  },
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const location = useLocation()

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="font-sans antialiased [overflow-wrap:anywhere] selection:bg-[rgba(79,184,178,0.24)]">
        <PostHogProvider>
          <AuthProvider>
            <Header />
            <main key={location.pathname} className="page-transition">
              {children}
            </main>
            <Footer />
            <TanStackDevtools
              config={{
                position: 'bottom-right',
              }}
              plugins={[
                {
                  name: 'Tanstack Router',
                  render: <TanStackRouterDevtoolsPanel />,
                },
                TanStackQueryDevtools,
              ]}
            />
          </AuthProvider>
        </PostHogProvider>
        <Scripts />
      </body>
    </html>
  )
}
