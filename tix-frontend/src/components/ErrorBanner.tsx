import type { ApiError } from "../lib/api";

export function ErrorBanner({ error }: { error: unknown }) {
  if (!error) return null;

  const maybe = error as Partial<ApiError> & { message?: string };
  const code = (maybe as any)?.code;
  const status = (maybe as any)?.status;

  return (
    <div className="card border-rose-200 bg-rose-50">
      <div className="font-semibold text-rose-800">Something went wrong</div>
      <div className="mt-1 text-sm text-rose-700">{maybe.message ?? "Unknown error"}</div>
      {(code || status) && (
        <div className="mt-2 text-xs text-rose-700/80">
          {status ? `HTTP ${status}` : null} {code ? `• ${code}` : null}
        </div>
      )}
    </div>
  );
}
