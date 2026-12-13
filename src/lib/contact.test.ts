import { describe, expect, it } from "vitest"

import { buildMailto, contactEmailError } from "./contact"

describe("buildMailto", () => {
  it("fills the subject from the topic and the body from the message", () => {
    const url = buildMailto({ topic: "bug", email: "", message: "The preview froze." }, "dev@example.com")
    expect(url).toBe("mailto:dev@example.com?subject=RankCmd%3A%20Bug%20report&body=The%20preview%20froze.")
  })

  it("ends the message with the sender's email to reply to", () => {
    const url = buildMailto({ topic: "question", email: " sam@example.com ", message: "Hi" }, "dev@example.com")
    expect(decodeURIComponent(url.split("body=")[1])).toBe("Hi\n\nReply to: sam@example.com")
  })

  it("keeps plus signs and ampersands in the message and the email", () => {
    const url = buildMailto({ topic: "other", email: "sam+rc@example.com", message: "a+b & c" }, "dev@example.com")
    expect(decodeURIComponent(url.split("body=")[1])).toBe("a+b & c\n\nReply to: sam+rc@example.com")
  })
})

describe("contactEmailError", () => {
  it("asks for an email when the field is empty", () => {
    expect(contactEmailError("  ")).toMatch(/^Enter your email/)
  })

  it("rejects an address without a domain", () => {
    expect(contactEmailError("sam@")).toMatch(/doesn't look right/)
  })

  it("accepts a normal address, ignoring spaces around it", () => {
    expect(contactEmailError(" sam@example.com ")).toBe("")
  })
})
