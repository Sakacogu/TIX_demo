export function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="card">
      <div className="animate-pulse text-slate-700">{label}</div>
    </div>
  );
}
