import type { MouseEvent } from 'react'

type LogoSize = 'sm' | 'md' | 'lg'

type LogoProps = {
  size?: LogoSize
  showWordmark?: boolean
  href?: string
  className?: string
  loading?: 'eager' | 'lazy'
}

const ICON_PX: Record<LogoSize, number> = {
  sm: 28,
  md: 36,
  lg: 48,
}

export default function Logo({
  size = 'md',
  showWordmark = true,
  href = '#top',
  className = '',
  loading,
}: LogoProps) {
  const px = ICON_PX[size]

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (href !== '#top') return
    event.preventDefault()
    if (window.scrollY <= 1) return
    const reduced =
      document.querySelector('.lite-mode') !== null ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <a
      className={`logo logo-${size}${className ? ` ${className}` : ''}`}
      href={href}
      aria-label="InBoxta home"
      onClick={handleClick}
    >
      <img
        className="logo-icon"
        src="/brand/inboxta-icon-tile.svg"
        width={px}
        height={px}
        alt=""
        decoding="async"
        loading={loading}
      />
      {showWordmark && <span className="logo-word">InBoxta</span>}
    </a>
  )
}
