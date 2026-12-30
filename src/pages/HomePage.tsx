import { useMemo } from 'react'
import { AppsSection } from '../components/apps/AppsSection'
import { PageShell } from '../components/layout/PageShell'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { ExternalLink } from '../components/ui/ExternalLink'
import { usePortfolioData } from '../context/PortfolioContext'

export function HomePage() {
  const { apps, siteConfig } = usePortfolioData()

  // Only count listings anyone can install (closed tests are invite-only)
  const publicOnPlay = useMemo(
    () => apps.filter((app) => app.status === 'live' && app.playStoreUrl).length,
    [apps]
  )
  const onAppStore = useMemo(
    () => apps.filter((app) => app.appStoreUrl).length,
    [apps]
  )

  return (
    <PageShell>
      <SiteHeader
        config={siteConfig}
        appCount={apps.length}
        playCount={publicOnPlay}
        appStoreCount={onAppStore}
      />
      <AppsSection apps={apps} />
      <p className="mt-16 max-w-md text-base leading-relaxed text-muted">
        <ExternalLink href="https://www.usethisweb.com/" className="font-medium text-fg">
          Use This Web
        </ExternalLink>{' '}
        collects my apps, web tools and small games in one place.
      </p>
      <SiteFooter config={siteConfig} />
    </PageShell>
  )
}
