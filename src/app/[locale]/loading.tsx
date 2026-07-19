export default function Loading() {
  return (
    <div
      role="status"
      className="mx-auto max-w-7xl animate-pulse px-4 py-10 motion-reduce:animate-none sm:px-6 lg:px-8"
      aria-busy="true"
    >
      <span className="sr-only">Loading…</span>
      <div className="bg-surface-strong h-5 w-28 rounded-full" />
      <div className="bg-surface-strong mt-5 h-12 w-3/4 max-w-xl rounded-2xl" />
      <div className="bg-surface-strong mt-4 h-6 w-full max-w-2xl rounded-xl" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="bg-surface-strong h-72 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
