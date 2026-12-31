export default function EbooksLoading() {
  return (
    <main className="container section" aria-busy="true" aria-label="Loading ebook library">
      <div className="ebook-loading-heading" />
      <div className="ebook-loading-filters">
        <div />
        <div />
        <div />
        <div />
      </div>
      <div className="ebook-grid">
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
