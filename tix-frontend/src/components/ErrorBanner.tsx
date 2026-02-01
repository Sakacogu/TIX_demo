import type { ApiError } from "../lib/api";

export function ErrorBanner({ error }: { error: unknown }) {
  if (!error) return null;

  const maybe = error as Partial<ApiError> & { message?: string };
  const code = (maybe as any)?.code;
  const status = (maybe as any)?.status;

  return (
    <div className="card border-rose-700 bg-rose-950/40">
      <div className="font-semibold text-rose-200">Something went wrong</div>
      <div className="mt-1 text-sm text-rose-200/90">{maybe.message ?? "Unknown error"}</div>
      {(code || status) && (
        <div className="mt-2 text-xs text-rose-200/80">
          {status ? `HTTP ${status}` : null} {code ? `• ${code}` : null}
        </div>
      )}
    </div>
  );
}
