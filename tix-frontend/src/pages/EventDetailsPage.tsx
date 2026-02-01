import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";
import { Loading } from "../components/Loading";
import { useAuth } from "../lib/auth";
import { asNumber, asString, firstDefined, formatDateTime, formatMoneyCents } from "../lib/format";

type TicketSelection = { ticketTypeId: string; quantity: number };

function getTicketTypes(data: any): any[] {
  return data?.ticketTypes ?? data?.ticket_types ?? data?.tickets ?? [];
}

export function EventDetailsPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [data, setData] = useState<any | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isBuying, setIsBuying] = useState(false);
  const [purchaseMessage, setPurchaseMessage] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        setError(null);
        const result = await api.getEvent(eventId ?? "");
        setData(result.event ?? result);
      } catch (e) {
        setError(e);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [eventId]);

  const ticketTypes = useMemo(() => getTicketTypes(data), [data]);

  function updateQuantity(ticketTypeId: string, next: number) {
    setQuantities((prev) => ({ ...prev, [ticketTypeId]: next }));
  }

  async function buyTickets() {
    if (!eventId) return;
    setPurchaseMessage(null);

    if (!user) {
      navigate("/login");
      return;
    }

    const items: TicketSelection[] = Object.entries(quantities)
      .map(([ticketTypeId, quantity]) => ({ ticketTypeId, quantity }))
      .filter((x) => x.quantity > 0);

    if (items.length === 0) {
      setPurchaseMessage("Select at least one ticket.");
      return;
    }

    try {
      setIsBuying(true);
      const result = await api.createBooking({ eventId, items, paymentToken: "ok" });
      const bookingId = result?.booking?.id ?? result?.id;
      setPurchaseMessage(`✅ Booking confirmed${bookingId ? ` (ID: ${bookingId})` : ""}`);
      setQuantities({});
    } catch (e: any) {
      setError(e);
    } finally {
      setIsBuying(false);
    }
  }

  const title = firstDefined(asString(data?.title), asString(data?.name)) ?? "Event";
  const description = firstDefined(asString(data?.description), asString(data?.details)) ?? "";
  const startsAt = firstDefined(asString(data?.startsAt), asString(data?.starts_at)) ?? "";
  const venueName = firstDefined(asString(data?.venue?.name), asString(data?.venueName), asString(data?.venue_name)) ?? "—";
  const categoryName = firstDefined(
    asString(data?.category?.name),
    asString(data?.categoryName),
    asString(data?.category),
  );
  const hasError = Boolean(error);
  const notFound = (error as any)?.status === 404;
  const startsAtMs = startsAt ? new Date(startsAt).getTime() : NaN;
  const isPastEvent = Number.isFinite(startsAtMs) ? startsAtMs < Date.now() : false;

  if (notFound) {
    return (
      <div className="space-y-6">
        <div className="card">
          <div className="text-lg font-semibold text-white">Event not found</div>
          <div className="mt-2 text-slate-300">This event does not exist or is no longer available.</div>
          <div className="mt-4">
            <Link to="/events" className="secondary inline-flex items-center justify-center">
              Back to events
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
          <Link to="/events">← Back to events</Link>
        </div>

        <div className="mt-2 text-2xl font-bold text-white">{title}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <span className="badge">🗓 {formatDateTime(startsAt)}</span>
          <span className="badge">📍 {venueName}</span>
          {categoryName && <span className="badge">🏷 {categoryName}</span>}
        </div>

        {description && <p className="mt-4 text-slate-200 leading-relaxed">{description}</p>}
      </div>

      {hasError && <ErrorBanner error={error} />}
      {isLoading && <Loading label="Loading event..." />}

      {!isLoading && !hasError && (
        <div className="card">
          <div className="text-lg font-semibold text-white">Tickets</div>
          <div className="mt-3 space-y-3">
            {ticketTypes.length === 0 ? (
              <div className="text-slate-300">No ticket types found for this event.</div>
            ) : (
              ticketTypes.map((tt: any) => {
                const id = firstDefined(asString(tt.id), asString(tt.ticketTypeId)) ?? "";
                const name = firstDefined(asString(tt.name), asString(tt.label)) ?? "Ticket";
                const priceCents = firstDefined(asNumber(tt.priceCents), asNumber(tt.price_cents));
                const remaining = firstDefined(asNumber(tt.remainingQuantity), asNumber(tt.remaining_quantity));

                return (
                  <div key={id} className="flex flex-col md:flex-row md:items-center gap-3 border border-slate-800 rounded-xl p-4">
                    <div className="flex-1">
                      <div className="font-semibold text-white">{name}</div>
                      <div className="text-sm text-slate-300 mt-1">
                        {priceCents !== undefined ? formatMoneyCents(priceCents) : "—"} •{" "}
                        {remaining !== undefined ? `${remaining} left` : "Availability unknown"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="secondary" onClick={() => updateQuantity(id, Math.max(0, (quantities[id] ?? 0) - 1))}>−</button>
                      <div className="w-10 text-center">{quantities[id] ?? 0}</div>
                      <button className="secondary" onClick={() => updateQuantity(id, (quantities[id] ?? 0) + 1)}>+</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 flex flex-col md:flex-row md:items-center gap-3">
            <button className="primary" onClick={buyTickets} disabled={isBuying || isPastEvent}>
              {isBuying ? "Purchasing..." : isPastEvent ? "Event has ended" : user ? "Buy tickets" : "Login to buy"}
            </button>
            {isPastEvent && <div className="text-slate-300">Ticket purchases are closed for past events.</div>}
            {purchaseMessage && <div className="text-slate-200">{purchaseMessage}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
