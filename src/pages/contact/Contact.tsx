import { useId, useState, type FormEvent } from "react"
import { CircleAlert } from "lucide-react"

import { SiteFooter } from "@/components/layout/SiteFooter"
import { SiteHeader } from "@/components/layout/SiteHeader"
import { Button } from "@/components/rc/Button"
import { SegmentedControl } from "@/components/rc/SegmentedControl"
import { TextField } from "@/components/rc/TextField"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useCopy } from "@/hooks/useCopy"
import {
  buildMailto,
  CONTACT_EMAIL,
  CONTACT_MESSAGE_MAX,
  CONTACT_TOPICS,
  contactEmailError,
  type ContactTopic,
} from "@/lib/contact"

/** /contact: a short form that opens the user's mail app with the message filled in, plus the address to copy. */
export default function Contact() {
  const [topic, setTopic] = useState<ContactTopic>("bug")
  const [email, setEmail] = useState("")
  const [emailError, setEmailError] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const messageId = useId()
  const titleId = useId()
  const { state: copyState, copy } = useCopy(CONTACT_EMAIL)

  const ready = CONTACT_EMAIL !== ""

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!ready) return
    const nextEmailError = contactEmailError(email)
    const nextError = message.trim() ? "" : "Write a message first, then open your email."
    setEmailError(nextEmailError)
    setError(nextError)
    if (nextEmailError || nextError) return
    window.location.href = buildMailto({ topic, email, message })
  }

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main className="grid-bg flex-1">
        <section className="mx-auto max-w-300 px-6 pt-16 pb-12 max-sm:px-4 max-sm:pt-12 max-sm:pb-8">
          <h1 className="type-display-xl mb-4 text-foreground max-sm:type-display">
            Contact the developer<span className="text-volt-ink">.</span>
          </h1>
          <p className="type-body-lg max-w-140 text-ink-muted">
            Found a bug, want a game or chatbot added, or have a question? Send a note.
          </p>
        </section>

        <div className="mx-auto max-w-300 px-6 pb-16 max-sm:px-4 max-sm:pb-12">
          <Card asChild className="brackets max-w-180">
            <section aria-labelledby={titleId}>
              <CardHeader className="mb-5">
                <div className="min-w-0 flex-1">
                  <CardTitle asChild>
                    <h2 id={titleId}>Write your message</h2>
                  </CardTitle>
                  <CardDescription className="mt-1">
                    This opens your email app with the message filled in. Nothing is sent until you press send there.
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent>
                <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
                  <SegmentedControl
                    label="Topic"
                    options={CONTACT_TOPICS.map((t) => ({ value: t.value, label: t.label }))}
                    value={topic}
                    onChange={(v) => setTopic(v as ContactTopic)}
                  />

                  <TextField
                    label="Your email"
                    type="email"
                    value={email}
                    onChange={(v) => {
                      setEmail(v)
                      if (emailError) setEmailError("")
                    }}
                    placeholder="nightowl@example.com"
                    hint="Added to the message so the developer can write back."
                    error={emailError}
                    autoComplete="email"
                    inputMode="email"
                  />

                  <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-4">
                      <Label htmlFor={messageId}>Message</Label>
                      <span className="type-code-sm text-ink-muted" aria-hidden="true">
                        {message.length}/{CONTACT_MESSAGE_MAX}
                      </span>
                    </div>
                    <Textarea
                      id={messageId}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value)
                        if (error) setError("")
                      }}
                      maxLength={CONTACT_MESSAGE_MAX}
                      placeholder="The preview shows my rating, but Nightbot posts an error."
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${messageId}-error` : undefined}
                      className="type-body min-h-40"
                    />
                    {error ? (
                      <p id={`${messageId}-error`} role="alert" className="type-caption flex items-center gap-1.5 text-danger">
                        <CircleAlert aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} strokeLinecap="square" />
                        {error}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-start gap-2">
                    <Button type="submit" icon="mail" disabled={!ready} aria-describedby={ready ? undefined : `${messageId}-off`}>
                      Open email
                    </Button>
                    {ready ? null : (
                      <p id={`${messageId}-off`} className="type-caption text-ink-muted">
                        Email isn't set up yet. Set VITE_CONTACT_EMAIL to turn this on.
                      </p>
                    )}
                  </div>
                </form>

                {ready ? (
                  <div className="mt-2 flex flex-wrap items-center gap-3 border-t pt-4">
                    <p className="type-body text-ink-muted">
                      No email app? Write to <span className="type-code-sm text-foreground">{CONTACT_EMAIL}</span>
                    </p>
                    <Button variant="ghost" size="sm" icon={copyState === "copied" ? "check" : "copy"} onClick={copy}>
                      {copyState === "copied" ? "Copied" : "Copy address"}
                    </Button>
                    <span aria-live="polite" className="sr-only">
                      {copyState === "copied" ? "Address copied" : copyState === "failed" ? "Couldn't copy. Select the address and copy it." : ""}
                    </span>
                  </div>
                ) : null}
              </CardContent>
            </section>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
