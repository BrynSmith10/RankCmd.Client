import { useRef, type FocusEvent, type KeyboardEvent } from "react"

const ARROWS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"])

/** Makes a Radix RadioGroup check the radio that arrow keys move focus to, every time.
 *
 *  Radix moves focus in a timeout after keydown and checks the radio only if the arrow key is still held
 *  when focus lands. A quick press, a slow render, or assistive tech that sends keydown and keyup together
 *  leaves focus on an unchecked radio. Here the arrow press is remembered until the next focus instead.
 *  Spread the handlers on the RadioGroup root. */
export function useArrowSelect<T extends string>(onValueChange: (value: T) => void) {
  const arrowPressed = useRef(false)
  return {
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      if (ARROWS.has(e.key)) arrowPressed.current = true
    },
    onFocus(e: FocusEvent<HTMLElement>) {
      if (!arrowPressed.current) return
      arrowPressed.current = false
      const el = e.target
      // Radix renders each radio as <button role="radio" value="…">.
      if (el instanceof HTMLButtonElement && el.getAttribute("role") === "radio" && !el.disabled) {
        onValueChange(el.value as T)
      }
    },
    onBlur(e: FocusEvent<HTMLElement>) {
      if (!e.currentTarget.contains(e.relatedTarget)) arrowPressed.current = false
    },
  }
}
