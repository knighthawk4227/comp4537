import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from './ui/button'
import { useAuth } from '@/context/AuthContext'
import {
  User,
  LogOut,
  Home,
  FileText,
  Archive,
  Star,
  Calendar,
  Info,
  Users,
  Heart,
  Menu,
  X,
} from 'lucide-react'

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const isLoggedIn = Boolean(user)
  const navLinks = [
    { label: 'Home', path: '/', icon: Home },
    { label: 'Articles', path: '/articles', icon: FileText },
    { label: 'Archives', path: '/archive/', icon: Archive },
    { label: 'Best Of Web', path: '/best-of-web', icon: Star },
    { label: 'Events', path: '/events', icon: Calendar },
    { label: 'About', path: '/about', icon: Info },
    { label: 'Join', path: '/participate', icon: Users },
    { label: 'Donate', path: '/donate', icon: Heart },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)]/80 backdrop-blur-xl">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          to="/"
          className="flex flex-shrink-0 items-center no-underline group"
        >
          <img
            src="/cg_logo.png"
            alt="Common Ground"
            className="h-13 w-auto object-contain bg-transparent mix-blend-multiply transition-all duration-200 group-hover:opacity-80"
          />
          <span className="sr-only">Common Ground</span>
        </Link>

        {/* Navigation */}
        <nav className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center py-0.5 md:flex">
          <div className="flex items-center border border-border rounded-xl bg-white py-0.5 px-2 shadow-sm gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className="group relative px-1 cursor-pointer"
                  activeProps={{
                    className: 'text-[var(--lagoon-deep)]',
                  }}
                  inactiveProps={{
                    className: 'text-slate-700',
                  }}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full hover:text-[var(--lagoon-deep)] transition-colors">
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </div>

                  {/* Flipped to pop DOWN (top-12) so it isn't hidden off the top of the screen */}
                  <span className="absolute top-12 left-[50%] -translate-x-[50%] z-50 origin-top scale-0 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md transition-all duration-300 ease-in-out group-hover:scale-100 whitespace-nowrap">
                    {link.label}
                  </span>
                </Link>
              )
            })}
          </div>
        </nav>

        <nav className="flex md:hidden items-center">
          <div className="flex items-center">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation"
              className="p-2 rounded-md hover:bg-slate-100"
            >
              {menuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            {menuOpen && (
              <div className="absolute left-4 top-full mt-2 w-64 rounded-lg bg-white border border-[var(--line)] shadow-md p-2 z-50">
                {navLinks.map((link) => {
                  const Icon = link.icon
                  return (
                    <Link
                      key={link.path}
                      to={link.path}
                      className="flex items-center gap-3 px-3 py-2 rounded hover:bg-[var(--sea-ink)]/5 text-[var(--sea-ink)]"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon className="h-4 w-4" />
                      {link.label}
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="flex flex-shrink-0 items-center gap-2 border-l border-[var(--line)] pl-2 ml-2 sm:pl-4">
          {isLoggedIn ? (
            // LOGGED IN STATE
            <>
              {user?.role === 'admin' ? (
                <>
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="hidden sm:inline-flex rounded-xl border-[var(--line)] bg-white text-[var(--sea-ink)] shadow-sm hover:bg-slate-50"
                  >
                    <Link to="/admin/publish">Publish Article</Link>
                  </Button>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="hidden sm:inline-flex rounded-xl border-[var(--line)] bg-white text-[var(--sea-ink)] shadow-sm hover:bg-slate-50"
                  >
                    <Link to="/admin">Admin Panel</Link>
                  </Button>
                </>
              ) : null}

              <Button
                asChild
                variant="outline"
                size="icon"
                className="group relative overflow-visible rounded-full border-[var(--line)] bg-white text-slate-800 shadow-sm hover:bg-slate-50"
              >
                <Link to="/profile" aria-label="Profile">
                  <User className="h-4 w-4" strokeWidth={1.5} />
                  <span className="absolute top-12 left-[50%] -translate-x-[50%] z-50 origin-top scale-0 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md transition-all duration-300 ease-in-out group-hover:scale-100 whitespace-nowrap pointer-events-none">
                    Profile
                  </span>
                </Link>
              </Button>

              <Button
                onClick={() => {
                  logout()
                  setTimeout(() => navigate({ to: '/' }), 50)
                }}
                variant="outline"
                size="icon"
                className="group relative overflow-visible rounded-full border-red-200 bg-white text-red-700 shadow-sm hover:bg-red-50 hover:text-red-800"
                aria-label="Logout"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} />
                <span className="absolute top-12 left-[50%] -translate-x-[50%] z-50 origin-top scale-0 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md transition-all duration-300 ease-in-out group-hover:scale-100 whitespace-nowrap pointer-events-none">
                  Logout
                </span>
              </Button>
            </>
          ) : (
            // LOGGED OUT STATE
            <>
              <Button
                asChild
                className="rounded-[10px] border-2 border-[var(--sea-ink)] bg-[var(--sea-ink)] px-4 py-2 text-sm font-bold text-white shadow-[4px_4px_0_var(--sea-ink)] transition-all hover:bg-[var(--cg-accent)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[3px_3px_0_var(--sea-ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
              >
                <Link
                  to="/login"
                  className="!text-white hover:!text-white font-bold"
                >
                  Log in
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
      <div className="h-1 w-full bg-[var(--sea-ink)]" />
    </header>
  )
}
