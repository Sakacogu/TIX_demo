import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";
import { Loading } from "../components/Loading";
import { asString, firstDefined, formatDateTime } from "../lib/format";

export function VenueDetailsPage() {
  const { venueId } = useParams();
  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        setError(null);
        const result = await api.getVenue(venueId ?? "");
        setData(result.venue ?? result);
      } catch (e) {
        setError(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [venueId]);

  const name = firstDefined(asString(data?.name), asString(data?.title)) ?? "Venue";
  const address = firstDefined(asString(data?.address), asString(data?.street)) ?? "";
  const capacity = firstDefined(data?.capacity, data?.maxCapacity);
  const events: any[] = data?.upcomingEvents ?? data?.events ?? [];
  const hasError = Boolean(error);
  const notFound = (error as any)?.status === 404;

  if (notFound) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="text-lg font-semibold text-slate-900">Venue not found</div>
          <div className="mt-2 text-slate-600">This venue does not exist or is no longer available.</div>
          <div className="mt-4">
            <Link to="/venues" className="secondary inline-flex items-center justify-center">
              Back to venues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="text-sm text-slate-400">
          <Link to="/venues">← Back to venues</Link>
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-900">{name}</div>
        <div className="mt-2 text-slate-600">{address}</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {capacity !== undefined && <span className="badge">👥 Capacity: {String(capacity)}</span>}
        </div>
      </div>

      {hasError && <ErrorBanner error={error} />}
      {isLoading && <Loading label="Loading venue..." />}

      {!isLoading && !hasError && (
        <div className="card">
          <div className="text-lg font-semibold text-slate-900">Upcoming events</div>
          <div className="mt-3 space-y-3">
            {events.length === 0 ? (
              <div className="text-slate-600">No upcoming events for this venue.</div>
            ) : (
              events.map((event) => {
                const id = firstDefined(asString(event.id), asString(event.eventId)) ?? "";
                const title = firstDefined(asString(event.title), asString(event.name)) ?? "Event";
                const startsAt = firstDefined(asString(event.startsAt), asString(event.starts_at)) ?? "";
                return (
                  <div key={id} className="border border-slate-200 rounded-xl p-4 flex items-center gap-3">
                    <div className="flex-1">
                      <div className="font-semibold text-slate-900">{title}</div>
                      <div className="text-sm text-slate-600 mt-1">{formatDateTime(startsAt)}</div>
                    </div>
                    <Link to={`/events/${id}`} className="secondary inline-flex items-center justify-center">
                      View event
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
