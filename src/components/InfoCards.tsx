import { useEffect, useRef, type ReactNode } from 'react'
import { content } from '../content'
import './InfoCards.css'

type CardProps = { title: string; className?: string; children: ReactNode; footer?: ReactNode }

export function AmbientCard({ title, className = '', children, footer }: CardProps) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const card = ref.current
    if (!card) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        card.classList.add('ambient-visible')
        card.classList.remove('ambient-paused')
        observer.unobserve(card)
      }
    }, { threshold: 0.25 })
    observer.observe(card)
    return () => observer.disconnect()
  }, [])
  return <article className={`ambient-card ${className}`} ref={ref}><h3>{title}</h3>{children}{footer}</article>
}

export function FocusCard() {
  return <AmbientCard title="Today's focus" className="focus-card" footer={<small>Pending Work: 6 · Sample</small>}>
    <div className="focus-row"><span>Action Required</span><b>3</b><i><em style={{ '--bar': '100%' } as React.CSSProperties} /></i></div>
    <div className="focus-row"><span>Reply Required</span><b>1</b><i><em style={{ '--bar': '34%' } as React.CSSProperties} /></i></div>
    <div className="focus-row"><span>Follow Up</span><b>2</b><i><em style={{ '--bar': '67%' } as React.CSSProperties} /></i></div>
  </AmbientCard>
}

export function DeadlineCard() {
  return <AmbientCard title="Deadline timeline" className="deadline-card" footer={<small>Source shown: sender-stated, AI-suggested or you-assigned</small>}>
    <div className="deadline-rail"><span>Overdue</span><span>Today</span><span>Tomorrow</span><span>This week</span></div>
  </AmbientCard>
}

export function DraftCard() {
  return <AmbientCard title="Draft ready, awaiting your approval" className="draft-card">
    <div className="draft-line"><span className="missing-chip">Missing: attachment</span><b className="lock-check">◆ <i>✓</i></b></div>
  </AmbientCard>
}

export function CommitmentsCard() {
  return <AmbientCard title="Commitments" className="commitments-card" footer={<small className="risk-tag">at risk</small>}>
    <div className="commitment-columns"><div><strong>Mine</strong><span>Proposal</span><span>Timeline</span></div><div><strong>Others’</strong><span>Review</span><span>Payment</span></div></div>
  </AmbientCard>
}

function ClosingInfoRows({ rows, mutedLast = false }: { rows: string[]; mutedLast?: boolean }) {
  return (
    <ul className="closing-info-rows">
      {rows.map((row, index) => (
        <li className={mutedLast && index === rows.length - 1 ? 'is-muted' : undefined} key={row}>
          {row}
        </li>
      ))}
    </ul>
  )
}

export function PrivacyCard() {
  const card = content.closingCards[0]
  return <AmbientCard title={card.title} className="privacy-ambient"><ClosingInfoRows rows={card.rows} /></AmbientCard>
}

export function BasicEmailCard() {
  const card = content.closingCards[1]
  return <AmbientCard title={card.title} className="basic-card"><ClosingInfoRows rows={card.rows} /></AmbientCard>
}

export function ProviderCard() {
  const card = content.closingCards[2]
  return <AmbientCard title={card.title} className="provider-card"><ClosingInfoRows rows={card.rows} mutedLast /></AmbientCard>
}

export function CategoryCard() {
  const categories = ['Action Required','Reply Required','Finance','OTP','Follow Up','Waiting','Meetings','Receipts','Newsletters','Done']
  return <AmbientCard title="Category cloud" className="category-card"><div className="category-cloud">{categories.map((category) => <span key={category}>{category}</span>)}</div></AmbientCard>
}

export function AskAiCard() {
  return <AmbientCard title="Ask AI" className="ask-card" footer={<small>Sources cited · Sample</small>}><p className="question">Which emails need my reply today?</p><p className="typed-answer">3 emails need a reply.</p></AmbientCard>
}
