import { useEffect, useRef, useState } from 'react'
import type { App } from '../../types/app'
import { usePortfolioData } from '../../context/PortfolioContext'
import { saveTesterRequestToFirestore } from '../../lib/firebase'

export interface ClosedTestingModalProps {
  app: App
  open: boolean
  onClose: () => void
}

type FormState = 'idle' | 'submitting' | 'success' | 'error'

export function ClosedTestingModal({ app, open, onClose }: ClosedTestingModalProps) {
  const { siteConfig } = usePortfolioData()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [formState, setFormState] = useState<FormState>('idle')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    setFormState('idle')
    onClose()
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormState('submitting')

    const trimmedName = name.trim()
    const trimmedEmail = email.trim()

    // 1. Save directly to Cloud Firestore (reliable, no CORS/adblocker issues)
    const firestorePromise = saveTesterRequestToFirestore({
      name: trimmedName,
      email: trimmedEmail,
      appId: app.id,
      appName: app.name,
      playStoreUrl: app.playStoreUrl,
    })

    // 2. Also notify via FormSubmit.co using FormData (avoids CORS preflight failure)
    const formData = new FormData()
    formData.append('name', trimmedName)
    formData.append('email', trimmedEmail)
    formData.append('app', app.name)
    formData.append('appId', app.id)
    formData.append('playStoreUrl', app.playStoreUrl || '')
    formData.append('_subject', `${app.name}: Closed Testing Interest`)
    formData.append('_template', 'table')
    formData.append('_captcha', 'false')
    formData.append(
      'message',
      `${trimmedName} (${trimmedEmail}) is interested in early/closed testing for ${app.name}.`,
    )

    const formSubmitPromise = fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(siteConfig.testingContactEmail)}`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      },
    ).then(async (res) => {
      if (!res.ok) throw new Error(`FormSubmit HTTP ${res.status}`)
      const data = await res.json().catch(() => null)
      if (data && (data.success === false || data.success === 'false')) {
        throw new Error(data.message || 'FormSubmit rejected')
      }
      return true
    })

    const [firestoreResult, formSubmitResult] = await Promise.allSettled([
      firestorePromise,
      formSubmitPromise,
    ])

    const savedToFirestore =
      firestoreResult.status === 'fulfilled' && firestoreResult.value === true
    const sentViaFormSubmit =
      formSubmitResult.status === 'fulfilled' && formSubmitResult.value === true

    if (savedToFirestore || sentViaFormSubmit) {
      setFormState('success')
      setName('')
      setEmail('')
    } else {
      setFormState('error')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      className="fixed inset-0 z-[100] m-auto w-[min(calc(100%-2rem),28rem)] max-h-[90vh] overflow-y-auto rounded-3xl border border-line bg-card p-0 text-fg shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      <div className="border-b border-line px-6 py-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {app.iconImage && (
              <img
                src={app.iconImage}
                alt={`${app.name} icon`}
                className="h-10 w-10 shrink-0 rounded-xl border border-line object-cover"
              />
            )}
            <div>
              <p className="font-mono text-[11px] text-accent">
                Closed testing
              </p>
              <h2 className="mt-0.5 text-lg font-medium tracking-tight">{app.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="cursor-pointer rounded-full p-2 text-muted transition-colors hover:bg-white/[0.06] hover:text-fg"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M18 6L6 18M6 6l12 12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="px-6 py-5">
        <p className="text-sm leading-relaxed text-muted">
          <strong className="font-medium text-fg">{app.name}</strong> is currently in{' '}
          <strong className="font-medium text-fg">closed testing</strong> on Google Play.
          The store listing is available to authorized testers.
        </p>

        {app.playStoreUrl && (
          <div className="mt-4 rounded-2xl border border-line bg-bg/60 p-3.5 text-xs text-muted">
            <span className="block font-medium text-fg">Already an approved tester?</span>
            <a
              href={app.playStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1.5 font-medium text-accent underline underline-offset-2 hover:opacity-80"
            >
              Open on Google Play
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            </a>
          </div>
        )}

        <p className="mt-4 text-sm leading-relaxed text-muted">
          Interested in early access or becoming a closed tester? Leave your name and Google Play
          email, and we&apos;ll invite you when a spot opens.
        </p>

        {formState === 'success' ? (
          <div className="mt-6 rounded-2xl border border-accent/20 bg-accent/10 px-4 py-3 text-sm text-accent">
            Thanks! We&apos;ll be in touch at the email you provided once your account is added to
            the closed test group.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor={`${app.id}-name`}
                className="block text-sm text-muted"
              >
                Name
              </label>
              <input
                id={`${app.id}-name`}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-bg px-3.5 py-3 text-base text-fg outline-none transition-colors placeholder:text-faint focus:border-accent/60 sm:text-sm"
                placeholder="Your name"
              />
            </div>
            <div>
              <label
                htmlFor={`${app.id}-email`}
                className="block text-sm text-muted"
              >
                Google Play Email
              </label>
              <input
                id={`${app.id}-email`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-line bg-bg px-3.5 py-3 text-base text-fg outline-none transition-colors placeholder:text-faint focus:border-accent/60 sm:text-sm"
                placeholder="you@example.com"
              />
            </div>

            {formState === 'error' && (
              <p className="text-sm text-rose-300">
                Something went wrong. Please try again or{' '}
                <a
                  href={`mailto:${siteConfig.testingContactEmail}?subject=${encodeURIComponent(
                    `${app.name}: Closed Testing Interest`,
                  )}&body=${encodeURIComponent(
                    `Hi,\n\nI would like to join closed testing for ${app.name}.\n\nName: ${name}\nGoogle Play Email: ${email}\n`,
                  )}`}
                  className="underline underline-offset-2"
                >
                  email {siteConfig.testingContactEmail}
                </a>
                .
              </p>
            )}

            <button
              type="submit"
              disabled={formState === 'submitting'}
              className="w-full cursor-pointer rounded-full bg-fg px-4 py-3 text-sm font-medium text-bg transition-transform duration-300 ease-out hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60"
            >
              {formState === 'submitting' ? 'Sending…' : 'Request early access'}
            </button>
          </form>
        )}
      </div>
    </dialog>
  )
}
