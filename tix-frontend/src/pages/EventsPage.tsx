import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";
import { Loading } from "../components/Loading";
import { asString, firstDefined, formatDateTime, formatMoneyCents } from "../lib/format";

function getEventTitle(event: any) {
  return firstDefined(asString(event.title), asString(event.name)) ?? "Untitled event";
}

function getVenueLabel(event: any) {
  const venue = event.venue ?? event.place ?? {};
  const name = firstDefined(asString(event.venueName), asString(venue.name), asString(event.venue_name));
  const city = firstDefined(asString(event.city), asString(venue.city), asString(event.venueCity), asString(event.venue_city));
  if (name && city) return `${name} • ${city}`;
  return name ?? city ?? "—";
}

function getStartsAt(event: any) {
  return firstDefined(asString(event.startsAt), asString(event.starts_at), asString(event.date), asString(event.start));
}

function getFromPriceCents(event: any) {
  return firstDefined(event.fromPriceCents, event.from_price_cents, event.minPriceCents, event.min_price_cents);
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<any | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);

  const params = useMemo(() => {
    return {
      categoryId: searchParams.get("categoryId") ?? "",
      city: searchParams.get("city") ?? "",
      venueId: searchParams.get("venueId") ?? "",
      sort: searchParams.get("sort") ?? "date",
      dateFrom: searchParams.get("dateFrom") ?? "",
      dateTo: searchParams.get("dateTo") ?? "",
    };
  }, [searchParams]);

  useEffect(() => {
    (async () => {
      try {
        const [catResult, venueResult] = await Promise.all([api.listCategories(), api.listVenues()]);
        setCategories(catResult?.categories ?? catResult ?? []);
        setVenues(venueResult?.venues ?? venueResult ?? []);
      } catch {
        setCategories([]);
        setVenues([]);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        setError(null);
        const result = await api.listEvents({
          categoryId: params.categoryId || undefined,
          city: params.city || undefined,
          venueId: params.venueId || undefined,
          sort: params.sort || undefined,
          dateFrom: params.dateFrom || undefined,
          dateTo: params.dateTo || undefined,
        });
        setData(result);
      } catch (e) {
        setError(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [params.categoryId, params.city, params.venueId, params.sort, params.dateFrom, params.dateTo]);

  const events: any[] = data?.events ?? data ?? [];
  const hasError = Boolean(error);

  function getCategoryLabel(category: any) {
    return firstDefined(asString(category.name), asString(category.title)) ?? "Category";
  }

  function getCategoryId(category: any) {
    return firstDefined(asString(category.id), asString(category.categoryId)) ?? "";
  }

  function getVenueFilterLabel(venue: any) {
    return firstDefined(asString(venue.name), asString(venue.title)) ?? "Venue";
  }

  function getVenueId(venue: any) {
    return firstDefined(asString(venue.id), asString(venue.venueId)) ?? "";
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Browse events</div>
        <div className="mt-2 text-slate-600 text-sm">
          Filter and sort upcoming events. This frontend is intentionally simple and matches your API use-cases.
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-7 gap-3">
          <div className="md:col-span-2">
            <label className="text-xs text-slate-600">City</label>
            <input
              className="w-full"
              value={params.city}
              onChange={(e) => {
                searchParams.set("city", e.target.value);
                setSearchParams(searchParams);
              }}
              placeholder="e.g. Reykjavík"
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">Category</label>
            <select
              className="w-full"
              value={params.categoryId}
              onChange={(e) => {
                searchParams.set("categoryId", e.target.value);
                setSearchParams(searchParams);
              }}
            >
              <option value="">All</option>
              {categories.map((category) => {
                const id = getCategoryId(category);
                return (
                  <option key={id || getCategoryLabel(category)} value={id}>
                    {getCategoryLabel(category)}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-600">Venue</label>
            <select
              className="w-full"
              value={params.venueId}
              onChange={(e) => {
                searchParams.set("venueId", e.target.value);
                setSearchParams(searchParams);
              }}
            >
              <option value="">All</option>
              {venues.map((venue) => {
                const id = getVenueId(venue);
                return (
                  <option key={id || getVenueFilterLabel(venue)} value={id}>
                    {getVenueFilterLabel(venue)}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-600">Sort</label>
            <select
              className="w-full"
              value={params.sort}
              onChange={(e) => {
                searchParams.set("sort", e.target.value);
                setSearchParams(searchParams);
              }}
            >
              <option value="date">Date</option>
              <option value="price">Price</option>
              <option value="popularity">Popularity</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-600">From</label>
            <input
              className="w-full"
              value={params.dateFrom}
              onChange={(e) => {
                searchParams.set("dateFrom", e.target.value);
                setSearchParams(searchParams);
              }}
              placeholder="YYYY-MM-DD"
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">To</label>
            <input
              className="w-full"
              value={params.dateTo}
              onChange={(e) => {
                searchParams.set("dateTo", e.target.value);
                setSearchParams(searchParams);
              }}
              placeholder="YYYY-MM-DD"
            />
          </div>
        </div>
      </div>

      {hasError && <ErrorBanner error={error} />}
      {isLoading && <Loading label="Loading events..." />}

      {!isLoading && !hasError && (
        <div className="space-y-3">
          {events.length === 0 ? (
            <div className="card">
              <div className="font-semibold">No events found</div>
              <div className="mt-1 text-sm text-slate-600">Try changing your filters.</div>
            </div>
          ) : (
            events.map((event) => {
              const id = firstDefined(asString(event.id), asString(event.eventId)) ?? "";
              const title = getEventTitle(event);
              const venue = getVenueLabel(event);
              const startsAt = getStartsAt(event);
              const fromPrice = getFromPriceCents(event);

              return (
                <div key={id} className="card flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex-1">
                    <div className="text-lg font-semibold text-slate-900">{title}</div>
                    <div className="mt-1 text-sm text-slate-600">{venue}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <span className="badge">🗓 {formatDateTime(startsAt)}</span>
                      {fromPrice !== undefined && <span className="badge">from {formatMoneyCents(fromPrice)}</span>}
                    </div>
                  </div>
                  <div>
                    <Link to={`/events/${id}`} className="inline-flex primary items-center justify-center">
                      View
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
