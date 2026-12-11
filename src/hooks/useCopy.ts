import { useEffect, useState } from "react"

export type CopyState = "idle" | "copied" | "failed"

const COPIED_MS = 2000

/** Copies text to the clipboard. `state` is "copied" for 2s after a copy, "failed" if the browser blocked it,
 *  and goes back to "idle" as soon as `text` changes, since the result was about the old text. */
export function useCopy(text: string, onCopy?: (text: string) => void) {
  const [result, setResult] = useState<{ state: CopyState; for: string }>({ state: "idle", for: "" })
  const state: CopyState = text && result.for === text ? result.state : "idle"

  useEffect(() => {
    if (result.state !== "copied") return
    const t = setTimeout(() => setResult({ state: "idle", for: "" }), COPIED_MS)
    return () => clearTimeout(t)
  }, [result])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setResult({ state: "copied", for: text })
      onCopy?.(text)
    } catch {
      setResult({ state: "failed", for: text })
    }
  }

  return { state, copy }
}
