import { Button } from "@/components/rc/Button"
import { useCopy } from "@/hooks/useCopy"

/** The mobile Copy bar (under 640px). The same command and copy behavior as CommandOutput's button. */
export function CopyBar({ command }: { command: string }) {
  const { state, copy } = useCopy(command)
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t bg-card px-4 pt-3 pb-[calc(--spacing(3)+env(safe-area-inset-bottom))] sm:hidden">
      <Button variant="primary" size="lg" block icon={state === "copied" ? "check" : "copy"} onClick={copy}>
        {state === "copied" ? "Copied" : "Copy command"}
      </Button>
      {state === "failed" ? (
        <p className="type-caption text-ink-muted">Your browser blocked copying. Scroll down to your command and copy it yourself.</p>
      ) : null}
      <span role="status" className="sr-only">
        {state === "copied" ? "Command copied." : state === "failed" ? "Copying didn't work." : ""}
      </span>
    </div>
  )
}
