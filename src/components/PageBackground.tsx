export default function PageBackground({ lite, reduced }: { lite: boolean; reduced: boolean }) {
  return (
    <div className={lite || reduced ? 'page-background pb-static' : 'page-background'} aria-hidden="true">
      <div className="pb-mesh" />
      <div className="pb-aurora pb-aurora-a" />
      <div className="pb-aurora pb-aurora-b" />
      <div className="pb-grid" />
      <div className="pb-dots" />
      <div className="pb-vignette" />
    </div>
  )
}
