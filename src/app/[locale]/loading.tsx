export default function Loading() {
  return (
    <main id="main-content" className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="h-5 w-28 rounded-full bg-surface-strong" />
      <div className="mt-5 h-12 w-3/4 max-w-xl rounded-2xl bg-surface-strong" />
      <div className="mt-4 h-6 w-full max-w-2xl rounded-xl bg-surface-strong" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-72 rounded-3xl bg-surface-strong" />
        ))}
      </div>
    </main>
  );
}
