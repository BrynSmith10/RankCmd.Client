import { describe, expect, it } from "vitest"

import { buildMailto } from "./contact"

describe("buildMailto", () => {
  it("fills the subject from the topic and the body from the message", () => {
    const url = buildMailto({ topic: "bug", name: "", message: "The preview froze." }, "dev@example.com")
    expect(url).toBe("mailto:dev@example.com?subject=RankCmd%3A%20Bug%20report&body=The%20preview%20froze.")
  })

  it("signs the message with the name when one is given", () => {
    const url = buildMailto({ topic: "question", name: " Sam ", message: "Hi" }, "dev@example.com")
    expect(decodeURIComponent(url.split("body=")[1])).toBe("Hi\n\n- Sam")
  })

  it("keeps plus signs and ampersands in the message", () => {
    const url = buildMailto({ topic: "other", name: "", message: "a+b & c" }, "dev@example.com")
    expect(decodeURIComponent(url.split("body=")[1])).toBe("a+b & c")
  })
})
