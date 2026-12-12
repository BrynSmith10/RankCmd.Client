import { Wordmark } from "@/components/rc/Wordmark"

/** The top bar: the full wordmark, or the compact one under 640px. */
export function SiteHeader() {
  return (
    <header className="h-16 border-b bg-card">
      <div className="mx-auto flex h-full max-w-300 items-center px-6 max-sm:px-4">
        <a href="/" aria-label="RankCmd home" className="inline-flex">
          <Wordmark className="max-sm:hidden" />
          <Wordmark compact className="sm:hidden" />
        </a>
      </div>
    </header>
  )
}
