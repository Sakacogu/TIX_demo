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
      sortBy: searchParams.get("sortBy") ?? "date",
      dateFrom: searchParams.get("dateFrom") ?? "",
      dateTo: searchParams.get("dateTo") ?? "",
    };
  }, [searchParams]);

  function updateQueryParam(key: string, value: string) {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    setSearchParams(nextParams);
  }

  function toIsoStartOfDay(value: string): string | undefined {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
    return new Date(`${value}T00:00:00.000Z`).toISOString();
  }

  function toIsoEndOfDay(value: string): string | undefined {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
    return new Date(`${value}T23:59:59.999Z`).toISOString();
  }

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
        const trimmedCity = params.city.trim();
        const result = await api.listEvents({
          categoryId: params.categoryId || undefined,
          city: trimmedCity.length >= 2 ? trimmedCity : undefined,
          venueId: params.venueId || undefined,
          sortBy: params.sortBy || undefined,
          fromDate: params.dateFrom ? toIsoStartOfDay(params.dateFrom) : undefined,
          toDate: params.dateTo ? toIsoEndOfDay(params.dateTo) : undefined,
        });
        setData(result);
      } catch (e) {
        setError(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [params.categoryId, params.city, params.venueId, params.sortBy, params.dateFrom, params.dateTo]);

  const events: any[] = data?.events ?? data ?? [];
  const hasError = Boolean(error);

  function getCategoryLabel(category: any) {
    return firstDefined(asString(category.name), asString(category.title)) ?? "Category";
  }

  function getCategoryId(category: any) {
    const id = firstDefined(asString(category.id), asString(category.categoryId));
    if (id) return id;
    const numericId = firstDefined(category.id, category.categoryId);
    return typeof numericId === "number" ? String(numericId) : "";
  }

  function getVenueFilterLabel(venue: any) {
    return firstDefined(asString(venue.name), asString(venue.title)) ?? "Venue";
  }

  function getVenueId(venue: any) {
    const id = firstDefined(asString(venue.id), asString(venue.venueId));
    if (id) return id;
    const numericId = firstDefined(venue.id, venue.venueId);
    return typeof numericId === "number" ? String(numericId) : "";
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Browse events</div>
        <div className="mt-2 text-slate-600 text-sm">
          Filter and sort upcoming events.
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-7 gap-3">
          <div className="md:col-span-2">
            <label className="text-xs text-slate-600">City</label>
            <input
              className="w-full"
              value={params.city}
              onChange={(event) => updateQueryParam("city", event.target.value)}
              placeholder="e.g. Reykjavík"
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">Category</label>
            <select
              className="w-full"
              value={params.categoryId}
              onChange={(event) => updateQueryParam("categoryId", event.target.value)}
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
              onChange={(event) => updateQueryParam("venueId", event.target.value)}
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
              value={params.sortBy}
              onChange={(event) => updateQueryParam("sortBy", event.target.value)}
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
              type="date"
              value={params.dateFrom}
              onChange={(event) => updateQueryParam("dateFrom", event.target.value)}
              placeholder="YYYY-MM-DD"
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">To</label>
            <input
              className="w-full"
              type="date"
              value={params.dateTo}
              onChange={(event) => updateQueryParam("dateTo", event.target.value)}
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
              <div className="font-semibold text-slate-900">No events found</div>
              <div className="mt-1 text-sm text-slate-700">Try changing your filters.</div>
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
