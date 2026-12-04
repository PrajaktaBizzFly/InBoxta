import { useEffect, useRef, type CSSProperties } from 'react'
import { content } from '../content'
import './HeroMailbox.css'

type HeroMail = (typeof content.heroMailbox)[number]
type MailStyle = CSSProperties & {
  '--hm-dot': string
  '--hm-chip-bg-dark': string
  '--hm-chip-text-dark': string
  '--hm-chip-bg-light': string
  '--hm-chip-text-light': string
}

const TIMING = {
  INTRO_MS: 6500,
  PLAY_MS: 5500,
  REST_MS: 5000,
  RESET_MS: 900,
} as const

export default function HeroMailbox({ lite, reduced }: { lite: boolean; reduced: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const mailbox = stage?.querySelector<HTMLElement>('.hm-mailbox')
    const door = stage?.querySelector<HTMLElement>('.hm-door')
    const flag = stage?.querySelector<HTMLElement>('.hm-flag')
    const led = stage?.querySelector<HTMLElement>('.hm-led')
    const glow = stage?.querySelector<HTMLElement>('.hm-inner-glow')
    const ring = stage?.querySelector<HTMLElement>('.hm-ring')
    const cards = Array.from(stage?.querySelectorAll<HTMLElement>('.hm-card') ?? [])
    if (!stage || !mailbox || !door || !flag || !led || !glow || !ring || cards.length !== 6) return

    const clamp = (value: number) => Math.max(0, Math.min(1, value))
    const eo = (value: number) => 1 - (1 - value) * (1 - value)
    const eio = (value: number) => value * value * (3 - 2 * value)

    let inView = false
    let started = false
    let disposed = false
    let frame = 0
    let restTimeout = 0
    let lastFrameTime: number | null = null
    let phase: 'intro' | 'rest' | 'reset' | 'play' = 'intro'
    let elapsed = 0
    let floatElapsed = 0

    const isActive = () => inView && !document.hidden
    const stopScheduler = () => {
      if (frame) cancelAnimationFrame(frame)
      if (restTimeout) clearTimeout(restTimeout)
      frame = 0
      restTimeout = 0
      lastFrameTime = null
    }

    const scaleValue = () => {
      const rect = stage.getBoundingClientRect()
      const next = Math.max(0.55, Math.min(1, rect.width / 600, rect.height / 620))
      stage.style.setProperty('--mb-scale', String(next))
      return next
    }

    const layout = () => {
      const scale = scaleValue()
      const height = stage.clientHeight
      if (window.innerWidth < 400) {
        return {
          scale: 0.62,
          cardScale: 1,
          width: 132,
          height: 84,
          x: [-71, 71, -71, 71, -71, 71],
          y: [0, 0, 92, 92, 184, 184],
          gridTop: height - 330 * scale - 20 * scale - 268 * scale,
        }
      }
      if (window.innerWidth < 768) {
        return {
          scale: 0.62,
          cardScale: 1,
          width: 104,
          height: 88,
          x: [-112, 0, 112, -112, 0, 112],
          y: [0, 0, 0, 96, 96, 96],
          gridTop: height - 330 * 0.62 - 20 * 0.62 - 234 * 0.62,
        }
      }
      const short = height < 620 * 0.62
      const cardHeight = short ? 100 : 112
      const gap = short ? 8 : 10
      const gridHeight = cardHeight * 2 + gap
      return {
        scale,
        cardScale: scale,
        width: short ? 150 : 168,
        height: cardHeight,
        x: [-178, 0, 178, -178, 0, 178],
        y: [0, 0, 0, short ? 108 : 122, short ? 108 : 122, short ? 108 : 122],
        gridTop: height - 330 * scale - 20 * scale - gridHeight * scale,
      }
    }

    const setCard = (card: HTMLElement, x: number, y: number, scale: number, rotation: number, opacity: number, priority: boolean) => {
      const l = layout()
      card.style.width = `${l.width}px`
      card.style.height = `${l.height}px`
      card.style.left = '50%'
      card.style.top = '0'
      card.style.transform = `translate3d(${x}px,${y}px,0) rotateZ(${rotation}deg) scale(${scale})`
      card.style.opacity = String(opacity)
      card.style.setProperty('--hm-priority', priority ? '1' : '0')
    }

    const renderFinal = () => {
      const l = layout()
      mailbox.style.opacity = '1'
      mailbox.style.transform = `translateX(-50%) translateY(0) scale(${l.scale})`
      door.style.transform = 'rotateX(100deg)'
      flag.style.transform = 'rotateZ(-8deg)'
      led.style.setProperty('--led-color', 'var(--hm-led-open)')
      glow.style.opacity = '.9'
      ring.style.setProperty('--ring-progress', '0')
      cards.forEach((card, index) => {
        setCard(card, l.x[index] * l.cardScale - (l.width * l.cardScale) / 2, l.gridTop + l.y[index] * l.cardScale, l.cardScale, 0, 1, index < 2)
      })
    }

    const renderSequence = (timeMs: number, intro: boolean) => {
      const time = timeMs / 1000
      const l = layout()
      const introProgress = intro ? eo(clamp(time / 1.1)) : 1
      mailbox.style.opacity = String(introProgress)
      mailbox.style.transform = `translateX(-50%) translateY(${(intro ? (1 - introProgress) * 40 : 0)}px) scale(${l.scale * (intro ? 0.82 + 0.18 * introProgress : 1)})`

      const doorProgress = eio(clamp((time - 0) / 0.9))
      const flagProgress = eo(clamp((time - 0) / 0.75))
      door.style.transform = `rotateX(${100 * doorProgress}deg)`
      const flagAngle = doorProgress > 0 ? -8 + 6 * (1 - flagProgress) : 70
      flag.style.transform = `rotateZ(${flagAngle}deg)`
      led.style.setProperty('--led-color', doorProgress > 0.5 ? 'var(--hm-led-open)' : 'var(--hm-led-closed)')
      glow.style.opacity = String(clamp(time / 0.9) * 0.9)
      ring.style.setProperty('--ring-progress', String(1 - clamp(time / 1.2)))

      const emerge = eio(clamp((time - 0.8) / 0.8))
      cards.forEach((card, index) => {
        const startX = 0
        const startY = l.gridTop + 330 * l.scale - 110 * l.scale
        if (time < 0.8) {
          setCard(card, startX - (l.width * l.cardScale) / 2, startY, l.cardScale * 0.7, 0, 0, false)
          return
        }
        if (time < 1.6) {
          setCard(card, startX - (l.width * l.cardScale) / 2, startY - emerge * 110 * l.cardScale, l.cardScale * (0.7 + 0.2 * emerge), index % 2 ? 2 : -2, clamp(emerge / 0.3), false)
          return
        }
        const spreadStart = 1.6 + index * 0.15
        const spread = eo(clamp((time - spreadStart) / 0.8))
        const settleTime = clamp((time - 3.6) / 0.5)
        const settleScale = settleTime < 1 ? 1 + 0.03 * Math.sin(settleTime * Math.PI) : 1
        const sort = eo(clamp((time - 4.1) / 0.9))
        const finalX = l.x[index] * l.cardScale - (l.width * l.cardScale) / 2
        const finalY = l.gridTop + l.y[index] * l.cardScale
        const stackX = - (l.width * l.cardScale) / 2
        const stackY = l.gridTop + 330 * l.scale - 110 * l.scale
        setCard(
          card,
          stackX + (finalX - stackX) * spread,
          stackY + (finalY - stackY) * spread,
          l.cardScale * (0.9 + 0.1 * spread) * settleScale * (index < 2 ? 1 + 0.03 * sort : 1),
          ((index % 2 ? 1 : -1) * (10 - 10 * spread)),
          clamp((time - spreadStart) / 0.24),
          index < 2 && sort > 0,
        )
        if (index === 3) card.style.setProperty('--hm-otp-opacity', String(Math.max(0.85, 1 - sort * 0.15)))
      })
    }

    const renderReset = (timeMs: number) => {
      const l = layout()
      const time = timeMs / 1000
      const close = eio(clamp((time - 0.5) / 0.4))
      door.style.transform = `rotateX(${100 * (1 - close)}deg)`
      flag.style.transform = `rotateZ(${-8 + 78 * close}deg)`
      led.style.setProperty('--led-color', close > 0.5 ? 'var(--hm-led-closed)' : 'var(--hm-led-open)')
      glow.style.opacity = String(0.9 * (1 - close))
      const stackY = l.gridTop + 330 * l.scale - 110 * l.scale
      cards.forEach((card, index) => {
        const reverse = cards.length - 1 - index
        const drop = eo(clamp((time - reverse * 0.06) / 0.4))
        const finalX = l.x[index] * l.cardScale - (l.width * l.cardScale) / 2
        const finalY = l.gridTop + l.y[index] * l.cardScale
        setCard(card, finalX + (-l.width * l.cardScale / 2 - finalX) * drop, finalY + (stackY - finalY) * drop, l.cardScale * (1 - 0.3 * drop), 0, 1 - clamp((drop - 0.7) / 0.3), false)
      })
    }

    const renderStaticFloat = () => {
      floatElapsed += 0.05
      cards.forEach((card, index) => {
        const l = layout()
        const y = l.gridTop + l.y[index] * l.cardScale + Math.sin(floatElapsed * 1.6 + index * 0.18) * 1.2
        setCard(card, l.x[index] * l.cardScale - (l.width * l.cardScale) / 2, y, l.cardScale, 0, 1, index < 2)
      })
    }

    const motionSupported = !lite && !reduced && 'IntersectionObserver' in window
    scaleValue()

    const renderCurrent = () => {
      if (!started) return renderFinal()
      if (phase === 'intro') renderSequence(elapsed, true)
      else if (phase === 'play') renderSequence(elapsed, false)
      else if (phase === 'reset') renderReset(elapsed)
      else renderFinal()
    }

    let tick: FrameRequestCallback
    tick = (now) => {
      frame = 0
      if (!isActive() || disposed) { lastFrameTime = null; return }
      const delta = lastFrameTime === null ? 0 : Math.min(now - lastFrameTime, 100)
      lastFrameTime = now
      elapsed += delta

      if (phase === 'intro') {
        renderSequence(elapsed, true)
        if (elapsed >= TIMING.INTRO_MS) { renderFinal(); phase = 'rest'; elapsed = 0 }
      } else if (phase === 'rest') {
        renderStaticFloat()
        if (elapsed >= TIMING.REST_MS) { phase = 'reset'; elapsed = 0 }
      } else if (phase === 'reset') {
        renderReset(elapsed)
        if (elapsed >= TIMING.RESET_MS) { phase = 'play'; elapsed = 0; renderSequence(0, false) }
      } else {
        renderSequence(elapsed, false)
        if (elapsed >= TIMING.PLAY_MS) { renderFinal(); phase = 'rest'; elapsed = 0 }
      }

      if (phase === 'rest') {
        restTimeout = window.setTimeout(() => {
          restTimeout = 0
          if (isActive() && !disposed) frame = requestAnimationFrame(tick)
        }, 50)
      } else if (!disposed) {
        frame = requestAnimationFrame(tick)
      }
    }

    const sync = () => {
      stage.classList.toggle('hm-paused', !isActive())
      if (!isActive()) { stopScheduler(); return }
      if (!frame && !restTimeout) frame = requestAnimationFrame(tick)
    }

    renderFinal()
    let resizeObserver: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => { scaleValue(); renderCurrent() })
      resizeObserver.observe(stage)
    } else {
      window.addEventListener('resize', () => { scaleValue(); renderCurrent() })
    }
    if (!motionSupported) return () => resizeObserver?.disconnect()

    const observer = new IntersectionObserver((entries) => {
      inView = Boolean(entries[0]?.isIntersecting)
      if (inView && !started) { started = true; phase = 'intro'; elapsed = 0 }
      sync()
    }, { threshold: 0.05 })
    observer.observe(stage)
    document.addEventListener('visibilitychange', sync)
    return () => {
      disposed = true
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      resizeObserver?.disconnect()
      stopScheduler()
    }
  }, [lite, reduced])

  return (
    <div className="hm-visual mb-stage">
      <div className="hm-stage" ref={stageRef} aria-hidden="true">
        <div className="hm-ground" />
        <div className="hm-ring" />
        <div className="hm-mailbox">
          <div className="hm-back-shell" />
          <div className="hm-side-panel" />
          <div className="hm-body">
            <div className="hm-rim" />
            <div className="hm-slot"><span /></div>
            <span className="hm-bolt hm-bolt-one" /><span className="hm-bolt hm-bolt-two" />
            <div className="hm-interior"><div className="hm-inner-glow" /><div className="hm-letter-stack" /></div>
            <div className="hm-door">
              <span className="hm-rivet hm-rivet-left" /><span className="hm-rivet hm-rivet-right" />
              <div className="hm-nameplate"><span>✉</span> InBoxta</div>
              <div className="hm-handle" />
              <span className="hm-led" />
            </div>
            <div className="hm-flag"><i /></div>
          </div>
          <div className="hm-post"><span /><i /><i /></div>
          <div className="hm-post-base"><b /><b /></div>
        </div>
        <div className="hm-cards">
          {content.heroMailbox.map((mail, index) => (
            <HeroMailCard mail={mail} index={index} key={mail.label} />
          ))}
        </div>
        {[0,1,2,3,4].map((index) => <span className={`hm-spark hm-spark-${index + 1}`} key={index} />)}
      </div>
      <p className="hm-caption">Sample emails for illustration</p>
      <ul className="sr-only" aria-label="Sample email labels and meanings">
        {content.heroMailbox.map((mail) => (
          <li key={mail.label}>{mail.label}: {mail.subject}. {mail.meaning}</li>
        ))}
      </ul>
    </div>
  )
}

function HeroMailCard({ mail, index }: { mail: HeroMail; index: number }) {
  const style: MailStyle = {
    '--hm-dot': mail.dot,
    '--hm-chip-bg-dark': mail.darkChipBg,
    '--hm-chip-text-dark': mail.darkChipText,
    '--hm-chip-bg-light': mail.lightChipBg,
    '--hm-chip-text-light': mail.lightChipText,
  }
  const badge = index === 0 ? '3' : index === 1 ? '1' : index === 4 ? '2' : null
  return (
    <div className={`hm-card hm-card-${index + 1}${badge ? ' hm-card-badge' : ''}`} style={style}>
      {badge && <span className="hm-badge" aria-label={`${badge} sample emails`}>{badge}</span>}
      <span className="hm-chip"><span className="hm-dot" />{mail.label}</span>
      <strong className="hm-subject">{mail.subject}</strong>
      <small>Sample email</small>
    </div>
  )
}
