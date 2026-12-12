/** The footer: the not-affiliated line (required), the contact link and the no-accounts promise. */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-300 justify-between gap-4 p-6 max-sm:flex-col max-sm:p-4">
        <p className="type-caption text-ink-muted">Not affiliated with Riot Games, Chess.com or Twitch.</p>
        <a href="/contact" className="type-caption text-volt-ink underline-offset-4 hover:underline">
          Contact the developer
        </a>
        <p className="type-caption text-ink-muted">No account. Nothing saved. Your command is the whole configuration.</p>
      </div>
    </footer>
  )
}
