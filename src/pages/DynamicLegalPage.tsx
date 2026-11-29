import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { LegalLayout } from '../components/legal/LegalLayout'
import { usePortfolioData } from '../context/PortfolioContext'
import type { LegalPageType } from '../types/app'
import { FindTheImposterPrivacyPage } from './FindTheImposterPrivacyPage'
import { GitMosaicPrivacyPage } from './GitMosaicPrivacyPage'
import { PulseAccountDeletionPage } from './PulseAccountDeletionPage'
import { PulsePrivacyPage } from './PulsePrivacyPage'
import { SwitchlyPrivacyPage } from './SwitchlyPrivacyPage'

interface DynamicLegalPageProps {
  type: LegalPageType
}

export function DynamicLegalPage({ type }: DynamicLegalPageProps) {
  const { projectSlug } = useParams<{ projectSlug: string }>()
  const { legalPages, isLoading } = usePortfolioData()

  const normalizedSlug = (projectSlug || '').toLowerCase().trim()

  // 1. Check dynamic Firestore-backed legal pages first (allows overriding hardcoded pages too)
  const dynamicMatch = legalPages.find(
    (item) => item.projectSlug.toLowerCase().trim() === normalizedSlug && item.type === type
  )

  const siblingType: LegalPageType = type === 'privacy' ? 'account-deletion' : 'privacy'
  const siblingPage = legalPages.find(
    (item) => item.projectSlug.toLowerCase().trim() === normalizedSlug && item.type === siblingType
  )

  useEffect(() => {
    if (dynamicMatch) {
      document.title = `${dynamicMatch.title} - ${dynamicMatch.appName}`
    }
  }, [dynamicMatch])

  if (dynamicMatch) {
    return (
      <LegalLayout
        appName={dynamicMatch.appName}
        title={dynamicMatch.title}
        subtitle={dynamicMatch.subtitle}
        effectiveDate={dynamicMatch.effectiveDate}
        lastUpdated={dynamicMatch.lastUpdated}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, children, ...props }) => {
              const isInternal = href?.startsWith('/')
              if (isInternal && href) {
                return (
                  <Link to={href} {...props}>
                    {children}
                  </Link>
                )
              }
              return (
                <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
                  {children}
                </a>
              )
            },
          }}
        >
          {dynamicMatch.markdown}
        </ReactMarkdown>

        {siblingPage && (
          <p className="mt-10 border-t border-zinc-800 pt-6 text-sm text-zinc-500">
            See also:{' '}
            <Link
              to={`/${siblingPage.projectSlug}/${siblingPage.type}`}
              className="text-zinc-400 hover:text-white"
            >
              {siblingPage.title}
            </Link>
          </p>
        )}
      </LegalLayout>
    )
  }

  // 2. Fall back to built-in hardcoded pages for existing apps
  if (type === 'privacy') {
    if (normalizedSlug === 'pulse') return <PulsePrivacyPage />
    if (normalizedSlug === 'gitmosaic') return <GitMosaicPrivacyPage />
    if (normalizedSlug === 'switchly') return <SwitchlyPrivacyPage />
    if (
      normalizedSlug === 'find-the-imposter' ||
      normalizedSlug === 'findtheimposter' ||
      normalizedSlug === 'imposter'
    ) {
      return <FindTheImposterPrivacyPage />
    }
  } else if (type === 'account-deletion') {
    if (normalizedSlug === 'pulse') return <PulseAccountDeletionPage />
  }

  // 3. Loading state while Firestore is still resolving
  if (isLoading) {
    return (
      <LegalLayout
        appName={projectSlug || 'Loading'}
        title={type === 'privacy' ? 'Privacy Policy' : 'Account & Data Deletion'}
        lastUpdated="Loading..."
      >
        <div className="space-y-4 animate-pulse">
          <div className="h-4 w-3/4 rounded bg-white/10" />
          <div className="h-4 w-full rounded bg-white/10" />
          <div className="h-4 w-5/6 rounded bg-white/10" />
        </div>
      </LegalLayout>
    )
  }

  // 4. Not found fallback
  return (
    <LegalLayout
      appName={projectSlug || 'Not Found'}
      title={type === 'privacy' ? 'Privacy Policy Not Found' : 'Account Deletion Page Not Found'}
      lastUpdated="—"
    >
      <p>
        No {type === 'privacy' ? 'Privacy Policy' : 'Account Deletion Policy'} has been published
        for <code>{projectSlug}</code> yet.
      </p>
      <p>
        <Link to="/">Return to all apps</Link>
      </p>
    </LegalLayout>
  )
}
