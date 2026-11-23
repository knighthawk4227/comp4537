export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--paper-bg)] px-6 py-16 text-[var(--sea-ink)]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-5">
        {/* Column 1: Branding & License */}
        <div className="lg:col-span-2 space-y-6">
          <a
            href="/"
            className="inline-flex items-center transition-opacity hover:opacity-85"
          >
            <img
              src="/cg_logo.png"
              alt="Common Ground"
              className="h-12 w-auto object-contain"
            />
          </a>
          <p className="max-w-xs text-sm leading-relaxed text-[var(--sea-ink-soft)]">
            Independent media serving the community with news on health, peace,
            and justice since 1982.
          </p>
        </div>

        {/* Column 2: Content Links */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--sea-ink)]">
            Resources
          </h4>
          <ul className="space-y-3 text-sm text-[var(--sea-ink-soft)]">
            <li>
              <a
                href="/archive"
                className="transition hover:text-[var(--cg-accent)]"
              >
                Archives
              </a>
            </li>
            <li>
              <a
                href="/best-of-web"
                className="transition hover:text-[var(--cg-accent)]"
              >
                Best of Web
              </a>
            </li>
            <li>
              <a
                href="/articles"
                className="transition hover:text-[var(--cg-accent)]"
              >
                Articles
              </a>
            </li>
          </ul>
        </div>

        {/* Column 3: Information */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--sea-ink)]">
            Information
          </h4>
          <ul className="space-y-3 text-sm text-[var(--sea-ink-soft)]">
            <li>
              <a
                href="/about"
                className="transition hover:text-[var(--cg-accent)]"
              >
                About
              </a>
            </li>
            <li>
              <a
                href="/participate"
                className="transition hover:text-[var(--cg-accent)]"
              >
                Participate
              </a>
            </li>
            <li>
              <a
                href="/donate"
                className="transition hover:text-[var(--cg-accent)]"
              >
                Donate
              </a>
            </li>
          </ul>
        </div>

        {/* Column 4: Legal */}
        <div className="space-y-4">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[var(--sea-ink)]">
            Legal
          </h4>
          <ul className="space-y-3 text-sm text-[var(--sea-ink-soft)]">
            <li>
              <a href="#" className="transition hover:text-[var(--cg-accent)]">
                Terms & Conditions
              </a>
            </li>
            <li>
              <a href="#" className="transition hover:text-[var(--cg-accent)]">
                Privacy Policy
              </a>
            </li>
            <li>
              <a href="#" className="transition hover:text-[var(--cg-accent)]">
                Disclaimer
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-16 flex max-w-7xl flex-col justify-between gap-4 border-t border-[var(--line)] pt-8 text-sm text-[var(--sea-ink-soft)] md:flex-row">
        <p>© 2026 Common Ground. All rights reserved.</p>
        <p>Built for the independent press.</p>
      </div>
    </footer>
  )
}
