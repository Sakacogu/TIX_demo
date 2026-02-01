import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";
import { Loading } from "../components/Loading";
import { asString, firstDefined } from "../lib/format";

export function VenuesPage() {
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        setError(null);
        const result = await api.listVenues();
        setData(result);
      } catch (e) {
        setError(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const venues: any[] = data?.venues ?? data ?? [];
  const hasError = Boolean(error);

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Venues</div>
        <div className="mt-2 text-sm text-slate-600">Browse venues and see their upcoming events.</div>
      </div>

      {hasError && <ErrorBanner error={error} />}
      {isLoading && <Loading label="Loading venues..." />}

      {!isLoading && !hasError && (
        <div className="space-y-3">
          {venues.map((venue) => {
            const id = firstDefined(asString(venue.id), asString(venue.venueId)) ?? "";
            const name = firstDefined(asString(venue.name), asString(venue.title)) ?? "Venue";
            const city = firstDefined(asString(venue.city), asString(venue.town)) ?? "—";

            return (
              <div key={id} className="card flex items-center gap-3">
                <div className="flex-1">
                  <div className="font-semibold text-slate-900">{name}</div>
                  <div className="text-sm text-slate-600 mt-1">{city}</div>
                </div>
                <Link to={`/venues/${id}`} className="primary inline-flex items-center justify-center">
                  View
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
