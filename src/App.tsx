import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { content } from './content'
import { useReducedMotion } from './hooks/useReducedMotion'
import { useDeviceTier } from './hooks/useDeviceTier'
import HeroMailbox from './components/HeroMailbox'
import Logo from './components/Logo'
import PageBackground from './components/PageBackground'
import { PrivacyCard, BasicEmailCard, ProviderCard } from './components/InfoCards'
import './App.css'

const Scene = lazy(() => import('./three/Scene'))

type FlowIconKey = typeof content.howItWorksSteps[number]['icon']

function FlowIcon({ icon }: { icon: FlowIconKey }) {
  const paths: Record<FlowIconKey, React.ReactNode> = {
    mailbox: <><path d="M7 10V4m10 6V4M5 10h14v4a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" /><path d="M12 19v3" /></>,
    sort: <><path d="M4 6h16M4 12h11M4 18h6" /><path d="m17 10 3 2-3 2" /></>,
    tasks: <><path d="m5 7 2 2 3-3M5 15l2 2 3-3M13 8h6m-6 8h6" /><circle cx="18" cy="19" r="2" /></>,
    approve: <><path d="m4 20 4.5-1 10.7-10.7a2.1 2.1 0 0 0-3-3L5.5 16z" /><path d="m14 7 3 3m-2 8 2 2 4-5" /></>,
    track: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2m-7 4 2 2 5-5" /></>,
  }

  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">{paths[icon]}</svg>
}

function reducedMotionQuery() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function ChapterVisual({ index, approved }: { index: number; approved: boolean }) {
  return (
    <div className={`chapter-visual chapter-visual-${index + 1}`} aria-hidden="true">
      {index === 0 && <div className="sort-lanes">
        <div><span>Action</span><span>Reply</span><span>Finance</span></div>
        <div><span>OTP</span><span>Promotions</span></div>
        <small>Noise lane · shrinks</small>
      </div>}
      {index === 1 && <div className="task-split">
        <strong>Sample mail</strong>
        <div>
          <span>Update proposal pricing · Critical / high priority</span>
          <span>Confirm the timeline · Medium / owner request</span>
          <span>Submit revised proposal · High / deadline stated</span>
        </div>
        <b>Due Fri 5:00 PM</b><small>Sender-stated</small>
      </div>}
      {index === 2 && <div className={`approval-visual${approved ? ' approved' : ''}`}>
        <span>Draft ready</span><b>Missing: attachment</b>
        <span className="approval-status">
          <span className="approval-icons">
            <svg className="approval-lock" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>
            <svg className="approval-check" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3.2 3.2L13 4.5" /></svg>
          </span>
          <span>{approved ? content.chapterVisuals.approved : content.chapterVisuals.awaiting}</span>
        </span>
      </div>}
      {index === 3 && <div className="commitment-visual">
        <div><strong>My commitments</strong><span>Proposal · Sample</span><span>Timeline · Sample</span></div>
        <div><strong>Others’ commitments</strong><span>Review · Sample</span><span>Payment · Sample</span></div>
        <b>at risk</b>
      </div>}
      {index === 4 && <div className="done-visual"><div><i>✓</i><i>✓</i><i>✓</i><i>✓</i></div><strong>Pending Work Zero</strong></div>}
    </div>
  )
}

type FooterLink = { label: string; href: string }

function FooterLinkGroup({ title, links, contactHref, className = '', children }: { title: string; links: FooterLink[]; contactHref: string; className?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const listId = useId()
  return (
    <nav className={`footer-link-group ${className}${open ? ' is-open' : ''}`} aria-label={`${title} links`}>
      <h2>
        <span className="footer-heading-text">{title}</span>
        <button
          type="button"
          className="footer-accordion-btn"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span>{title}</span>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
        </button>
      </h2>
      <div className="footer-group-panel" id={listId}>
        <ul>{links.map((link) => (
          <li key={link.label}><a href={link.href === 'contact' ? contactHref : link.href}>{link.label}</a></li>
        ))}</ul>
        {children}
      </div>
    </nav>
  )
}

const CURRENT_YEAR = new Date().getFullYear()

function App() {
  const progress = useRef(0)
  const paused = useRef(false)
  const invalidate = useRef<(() => void) | null>(null)
  const flowRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const tier = useDeviceTier()
  const [approved, setApproved] = useState(false)
  const [team, setTeam] = useState(false)
  const [pausedUi, setPausedUi] = useState(false)
  const [navScrolled, setNavScrolled] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [sceneRendered, setSceneRendered] = useState(false)
  const [lite, setLite] = useState(() => {
    try {
      const saved = localStorage.getItem('inboxta-lite')
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
      return saved === 'true' || reducedMotionQuery() || Boolean(connection?.saveData) ||
        connection?.effectiveType === '2g' || connection?.effectiveType === '3g'
    } catch {
      return reducedMotionQuery()
    }
  })
  const appUrl = import.meta.env.VITE_APP_URL || '#'
  const rawLoginUrl = import.meta.env.VITE_APP_LOGIN_URL?.trim() || ''
  const loginHref = rawLoginUrl || '#'
  const loginIsExternal = /^https?:\/\//i.test(loginHref) && typeof window !== 'undefined' && (() => {
    try { return new URL(loginHref, window.location.origin).origin !== window.location.origin } catch { return true }
  })()
  const loginRel = loginIsExternal ? 'noopener' : undefined
  const handleLoginClick = loginHref === '#' ? (event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault() : undefined
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim()
  const contactHref = contactEmail ? `mailto:${contactEmail}` : '#contact'
  const footer = content.footer

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (lite || reduced) root.style.scrollBehavior = 'auto'
    else root.style.removeProperty('scroll-behavior')
    return () => { root.style.removeProperty('scroll-behavior') }
  }, [lite, reduced])

  useLayoutEffect(() => {
    let theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    try {
      const saved = localStorage.getItem('inboxta-theme')
      if (saved === 'dark' || saved === 'light') theme = saved
    } catch {}
    document.documentElement.dataset.theme = theme
  }, [])

  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('inboxta-theme', next) } catch {}
  }


  useEffect(() => {
    if (lite || tier === 'low' || reduced) return
    const start = () => setSceneReady(true)
    const idle = window.setTimeout(start, 800)
    return () => {
      window.clearTimeout(idle)
    }
  }, [lite, tier, reduced])

  useEffect(() => {
    if (lite || !sceneReady || sceneRendered) return
    const watchdog = window.setTimeout(() => setLite(true), 15000)
    return () => window.clearTimeout(watchdog)
  }, [lite, sceneReady, sceneRendered])

  useEffect(() => {
    const elements = document.querySelectorAll('.reveal')
    const flow = flowRef.current
    if (lite || reduced || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('visible'))
      flow?.classList.remove('flow-motion-ready')
      flow?.classList.add('flow-visible')
      return
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.target === flow) {
          if (entry.isIntersecting) {
            flow?.classList.add('flow-visible')
            observer.unobserve(entry.target)
          }
          return
        }
        if (entry.target.matches('.story-chapter .chapter-card')) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
            observer.unobserve(entry.target)
          }
          return
        }
        entry.target.classList.toggle('visible', entry.isIntersecting)
      })
    }, { threshold: 0.12 })
    elements.forEach((element) => observer.observe(element))
    if (flow) {
      if (lite || reduced) {
        flow.classList.remove('flow-motion-ready')
        flow.classList.add('flow-visible')
      } else if (!flow.classList.contains('flow-visible')) {
        flow.classList.add('flow-motion-ready')
        observer.observe(flow)
      }
    }
    return () => observer.disconnect()
  }, [lite, reduced])

  const togglePause = () => {
    const next = !pausedUi
    setPausedUi(next)
    paused.current = next
  }

  const backToTop = () => window.scrollTo({ top: 0, behavior: lite || reduced ? 'auto' : 'smooth' })

  return (
    <div className={lite ? 'app lite-mode' : 'app'} id="top">
      <PageBackground lite={lite} reduced={reduced} />
      <nav className={navScrolled ? 'nav nav-scrolled' : 'nav'} aria-label="Primary">
        <div className="nav-inner">
          <Logo size="md" href="#top" />
          <div className="nav-links">
            {content.nav.map((item) => <a href={item === 'How it works' ? '#how-it-works' : `#${item.toLowerCase()}`} key={item}>{item}</a>)}
          </div>
          <div className="nav-actions">
            <button className="icon-button" type="button" onClick={toggleTheme} aria-label="Toggle color theme">◐</button>
            <button className="icon-button" type="button" onClick={togglePause} aria-pressed={pausedUi}>{pausedUi ? '▶' : 'Ⅱ'}<span className="sr-only">{pausedUi ? 'Play animation' : 'Pause animation'}</span></button>
            <a
              className="nav-login"
              href={loginHref}
              onClick={handleLoginClick}
              rel={loginRel}
              aria-disabled={loginHref === '#' ? 'false' : undefined}
            >
              {content.navLabels.login}
            </a>
            <a className="nav-cta" href={appUrl}>{content.navLabels.startFree}</a>
          </div>
        </div>
      </nav>

      <div className="scene-wrap" aria-hidden="true">
        <div className="css-fallback"><div /><div /><div /><div /></div>
        {!lite && sceneReady && <Suspense fallback={null}>
          <Scene progress={progress} paused={paused} approved={approved} team={team} reduced={reduced} tier={tier} onInvalidate={(fn) => { invalidate.current = fn }} onFallback={() => setLite(true)} onReady={() => setSceneRendered(true)} />
        </Suspense>}
      </div>

      <main>
        <section className="hero chapter" id="hero">
          <div className="hero-main">
            <p className="eyebrow">{content.hero.eyebrow}</p>
            <h1>
              {content.hero.title.slice(0, content.hero.title.indexOf('Zero'))}
              <span className="hero-zero">Zero</span>
              {content.hero.title.slice(content.hero.title.indexOf('Zero') + 4)}
            </h1>
            <p className="hero-subhead">{content.hero.subhead}</p>
            <div className="hero-actions"><a className="button primary" href={appUrl}>Start free</a><a className="button secondary" href="#how-it-works">See how it works</a></div>
          </div>
          <HeroMailbox lite={lite} reduced={reduced} />
          <div className="hero-support">
            <p className="trust">{content.trust}</p>
            <div className="trust-badges" aria-label="InBoxta availability and privacy basis">
              {content.trustBadges.map((badge) => <span key={badge}>{badge}</span>)}
            </div>
          </div>
          <div className="hero-chips" aria-label="Mailbox status">
            {content.heroChips.map((chip) => (
              <div className={`hero-chip hero-chip-${chip.kind}`} key={chip.title}>
                <span className="chip-icon" aria-hidden="true">{chip.kind === 'lock' ? '◆' : chip.kind === 'gmail' ? '●' : '✓'}</span>
                <span className="hero-chip-copy"><strong>{chip.title}</strong><small>{chip.detail}</small></span>
              </div>
            ))}
          </div>
        </section>
        <div className="category-marquee" aria-label="Supported mail categories">
          <div className="marquee-track">
            {[0, 1].map((copy) => <div className="marquee-set" key={copy} aria-hidden={copy === 1}>
              {content.categoryMarquee.map((category) => <span key={`${copy}-${category}`}>{category}</span>)}
            </div>)}
          </div>
        </div>

        <section className="how-it-works-section" id="how-it-works" aria-labelledby="how-it-works-heading" ref={flowRef}>
          <div className="flow-heading">
            <h2 id="how-it-works-heading">{content.howItWorks.heading}</h2>
            <p>{content.howItWorks.subhead}</p>
          </div>
          <ol className="flow-list">
            {content.howItWorksSteps.map((step, index) => (
              <li className="flow-step" key={step.title}>
                <article className="flow-step-card">
                  <span className="flow-number" aria-hidden="true">{index + 1}</span>
                  <FlowIcon icon={step.icon} />
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              </li>
            ))}
          </ol>
          <p className="flow-summary">{content.howItWorks.summary}</p>
          <p className="flow-note">{content.howItWorks.note}</p>
          <a className="button primary flow-cta" href={appUrl}>{content.howItWorks.cta}</a>
        </section>

        <div className="section-divider" aria-hidden="true"><span>◆</span></div>
        <section className="story-section" aria-labelledby="story-heading">
          <h2 id="story-heading" className="sr-only">How InBoxta handles pending work</h2>
          <div className="story-grid">
          {content.chapters.map((chapter, index) => (
            <article className="story-chapter" id={chapter.id} key={chapter.id}>
              <div className="chapter-card reveal" tabIndex={-1}>
                <p className="eyebrow">{chapter.eyebrow}</p><h2>{chapter.title}</h2><p>{chapter.body}</p>
                {index === 0 && <div className="chips" aria-label="Email categories">{chapter.categories?.map((category) => <span key={category}>{category}</span>)}</div>}
                {index === 2 && <div className="approval-demo">
                  <div className="completeness"><span>Included: proposal, timeline</span><span className="missing">Missing: attachment</span></div>
                  <button type="button" className={approved ? 'approve-button approved' : 'approve-button'} onClick={() => setApproved(true)}>{approved ? '✓ Approved' : 'Approve & send'}</button>
                </div>}
                {index === 3 && <div className="commitments"><div><span>My Commitments</span><strong>3 active</strong></div><div><span>Others’ Commitments</span><strong>5 waiting</strong></div></div>}
                <ChapterVisual index={index} approved={approved} />
              </div>
            </article>
          ))}
          </div>
        </section>

        <div className="section-divider" aria-hidden="true"><span>✓</span></div>
        <section className="chapter privacy-section" id="privacy">
          <div className="privacy-card reveal">
            <p className="eyebrow">{content.privacy.eyebrow}</p><h2>{content.privacy.title}</h2><p>{content.privacy.body}</p>
            <div className="privacy-grid">{content.privacy.nodes.map((node) => <div className="privacy-node" key={node}>{node}</div>)}</div>
            <ul className="security-list">{content.privacy.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
          </div>
        </section>

        <div className="section-divider" aria-hidden="true"><span>◆</span></div>
        <section className="chapter account-section" id="accounts">
          <div className="account-card">
            <p className="eyebrow">Built for one. Ready for the team.</p><h2>Built for one. Ready for the team.</h2>
            <p>Connect a mailbox as an individual, or let an Organisation Admin approve every mailbox connection.</p>
            <div className="segmented" role="group" aria-label="Account type">
              <button type="button" className={!team ? 'active' : ''} aria-pressed={!team} onClick={() => setTeam(false)}>Individual</button>
              <button type="button" className={team ? 'active' : ''} aria-pressed={team} onClick={() => setTeam(true)}>Team</button>
            </div>
            <p className="account-note">{team ? 'Admins approve mailbox connections. Admins manage people, billing and settings, but do not read other users’ mail.' : 'One professional. One mailbox. Your work stays yours.'}</p>
          </div>
        </section>

        <div className="section-divider" aria-hidden="true"><span>✓</span></div>
        <section className="plans-section" id="plans">
          <p className="eyebrow">Plans</p><h2>Start free. Grow when you're ready.</h2><p className="pricing-note">Pricing: contact us / coming soon</p>
          <div className="plans-grid">{content.plans.map((plan) => <article className="plan-card" key={plan.name}>
            <h3>{plan.name}</h3><dl>
              <div><dt>Seats</dt><dd>{plan.seats}</dd></div><div><dt>Mailboxes</dt><dd>{plan.mailboxes}</dd></div><div><dt>AI analysis</dt><dd>{plan.ai}</dd></div><div><dt>Reply drafts</dt><dd>{plan.drafts}</dd></div><div><dt>{plan.team.label}</dt><dd className={plan.team.value === 'Not included' ? 'plan-muted' : undefined}>{plan.team.value}</dd></div>
            </dl>
          </article>)}</div>
          <p className="footnote">Limits are indicative and may change. Pricing coming soon.</p>
          <p className="channel-note">Gmail today. Outlook coming soon.</p>
        </section>

        <section className="final-section" id="contact"><h2>{content.final.title}</h2><p>{content.final.body}</p><div className="hero-actions"><a className="button primary" href={appUrl}>Start free</a><a className="button secondary" href={contactHref}>{footer.labels.requestTrial}</a></div></section>
        <section className="final-info-row" aria-label="Additional InBoxta information">
          <PrivacyCard /><BasicEmailCard /><ProviderCard />
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo size="lg" showWordmark loading="lazy" />
            <p>{footer.description}</p>
            <div className="footer-badges">{footer.badges.map((badge) => <span key={badge}>{badge}</span>)}</div>
            <p className="footer-assurance">{footer.assurance}</p>
            {content.footerSocials.length > 0 && <nav aria-label="Social links"><ul className="footer-socials">{content.footerSocials.map((social) => <li key={social.label}><a href={social.href}>{social.label}</a></li>)}</ul></nav>}
          </div>
          <FooterLinkGroup title={footer.headings.product} links={footer.productLinks} contactHref={contactHref} />
          <FooterLinkGroup title={footer.headings.trust} links={footer.trustLinks} contactHref={contactHref} className="footer-trust-group">
            <p className="footer-data-basis">{footer.labels.dataBasis}</p>
          </FooterLinkGroup>
          <FooterLinkGroup title={footer.headings.company} links={footer.companyLinks} contactHref={contactHref} />
          <div className="footer-start-group">
            <h2>{footer.headings.getStarted}</h2>
            <a className="button primary footer-cta" href={appUrl}>{footer.labels.startFree}</a>
            <a
              className="button secondary footer-cta footer-login"
              href={loginHref}
              onClick={handleLoginClick}
              rel={loginRel}
              aria-disabled={loginHref === '#' ? 'false' : undefined}
            >
              {footer.labels.login}
            </a>
            <a className="button secondary footer-cta" href={contactHref}>{footer.labels.requestTrial}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {CURRENT_YEAR} InBoxta. {footer.labels.copyright}</p>
          <nav aria-label="Legal links"><ul>
            <li><a href="#privacy">{footer.labels.privacy}</a></li>
            <li><a href="#terms">{footer.labels.terms}</a></li>
            <li><a href="#security">{footer.labels.security}</a></li>
          </ul></nav>
          <button className="back-to-top" type="button" onClick={backToTop}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 5-5 5 5M8 3v10" /></svg>
            {footer.labels.backToTop}
          </button>
        </div>
      </footer>
    </div>
  )
}

export default App
