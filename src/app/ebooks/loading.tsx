export default function EbooksLoading() {
  return (
    <main className="container section" aria-busy="true" aria-label="Loading ebook library">
      <p className="muted" role="status">Loading learning library...</p>
      <div className="ebook-loading-heading" aria-hidden="true" />
      <div className="ebook-loading-filters" aria-hidden="true">
        <div />
        <div />
        <div />
        <div />
      </div>
      <div className="ebook-grid" aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <div className="card ebook-loading-card" key={item}>
            <div className="ebook-loading-cover" />
            <div className="ebook-loading-line" />
            <div className="ebook-loading-line short" />
          </div>
        ))}
      </div>
    </main>
  );
}
