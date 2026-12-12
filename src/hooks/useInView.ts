import { useEffect, useState, type RefObject } from "react"

/** Whether the element is on screen. `rootMargin` shrinks the viewport, e.g. to leave room for a sticky bar. */
export function useInView(ref: RefObject<HTMLElement | null>, rootMargin?: string): boolean {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, rootMargin])
  return inView
}
