import { z } from "zod"

/** Where "Contact the developer" sends mail. Read from VITE_CONTACT_EMAIL; empty until it's set, and the page
 *  turns its email button off while it is. */
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL ?? "").trim()

export const CONTACT_TOPICS = [
  { value: "bug", label: "Bug", subject: "Bug report" },
  { value: "feature", label: "Feature request", subject: "Feature request" },
  { value: "question", label: "Question", subject: "Question" },
  { value: "other", label: "Other", subject: "Message" },
] as const

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"]

/** Long mailto links get cut off by some mail clients, so the message is capped. */
export const CONTACT_MESSAGE_MAX = 1500

export interface ContactMessage {
  topic: ContactTopic
  /** The sender's address, so the developer can write back. Mail apps may send from a different account. */
  email: string
  message: string
}

const emailSchema = z.email()

/** The error for the email field, or "" when the address is usable. */
export function contactEmailError(email: string): string {
  const value = email.trim()
  if (!value) return "Enter your email so the developer can write back."
  if (!emailSchema.safeParse(value).success) return "That email doesn't look right. Check it, like nightowl@example.com."
  return ""
}

/** A mailto: link with the subject and body filled in, for the user's own mail app to send. */
export function buildMailto({ topic, email, message }: ContactMessage, to = CONTACT_EMAIL): string {
  const t = CONTACT_TOPICS.find((x) => x.value === topic) ?? CONTACT_TOPICS[0]
  const signOff = email.trim() ? `\n\nReply to: ${email.trim()}` : ""
  const params = new URLSearchParams({
    subject: `RankCmd: ${t.subject}`,
    body: `${message.trim()}${signOff}`,
  })
  // URLSearchParams writes spaces as "+", which mail apps show literally. mailto wants %20.
  return `mailto:${to}?${params.toString().replace(/\+/g, "%20")}`
}
