export function CatalogSkeleton() {
  return (
    <section
      className="wrap page-section fng-skeleton-page"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="fng-skeleton-header">
        <div className="fng-shimmer fng-sk-title" />
        <div className="fng-shimmer fng-sk-sub" />
      </div>

      <div className="fng-shimmer fng-sk-filter-bar" />

      <div className="fng-sk-catalog-grid">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div className="fng-sk-card" key={idx}>
            <div className="fng-shimmer fng-sk-card-media" />
            <div className="fng-shimmer fng-sk-line-sm" />
            <div className="fng-shimmer fng-sk-line-lg" />
            <div className="fng-shimmer fng-sk-line-md" />
          </div>
        ))}
      </div>
    </section>
  )
}

export function LabSkeleton() {
  return (
    <section
      className="wrap page-section fng-skeleton-page"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="fng-skeleton-header">
        <div className="fng-shimmer fng-sk-title" />
        <div className="fng-shimmer fng-sk-sub" />
      </div>

      <div className="fng-sk-lab-grid">
        <div className="fng-sk-panel">
          <div className="fng-shimmer fng-sk-tabs" />
          <div className="fng-sk-note-grid">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div className="fng-shimmer fng-sk-note-card" key={idx} />
            ))}
          </div>
          <div className="fng-shimmer fng-sk-slider-block" />
          <div className="fng-shimmer fng-sk-slider-block" />
        </div>

        <div className="fng-sk-stage">
          <div className="fng-shimmer fng-sk-bottle" />
          <div className="fng-shimmer fng-sk-bar" />
          <div className="fng-shimmer fng-sk-bar" />
          <div className="fng-shimmer fng-sk-bar" />
          <div className="fng-shimmer fng-sk-cta" />
        </div>
      </div>
    </section>
  )
}

export function PageListSkeleton() {
  return (
    <section
      className="wrap page-section fng-skeleton-page"
      aria-busy="true"
      aria-label="Memuat halaman"
    >
      <div className="fng-skeleton-header">
        <div className="fng-shimmer fng-sk-title" />
        <div className="fng-shimmer fng-sk-sub" />
      </div>

      <div className="fng-sk-list">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div className="fng-sk-list-row" key={idx}>
            <div className="fng-shimmer fng-sk-line-md" />
            <div className="fng-shimmer fng-sk-line-lg" />
            <div className="fng-shimmer fng-sk-line-sm" />
          </div>
        ))}
      </div>
    </section>
  )
}
