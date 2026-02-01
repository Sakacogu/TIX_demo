import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { ErrorBanner } from "../components/ErrorBanner";
import { Loading } from "../components/Loading";
import { useAuth } from "../lib/auth";
import { asString, firstDefined, formatDateTime, formatMoneyCents } from "../lib/format";

export function AccountPage() {
  const navigate = useNavigate();
  const { user, refreshMe, logout } = useAuth();

  const [bookings, setBookings] = useState<any[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const hasError = Boolean(error);

  function canCancelBooking(startsAtRaw: string | undefined): boolean {
    if (!startsAtRaw) return false;
    const startsAtMs = new Date(startsAtRaw).getTime();
    if (Number.isNaN(startsAtMs)) return false;
    return startsAtMs - Date.now() > 24 * 60 * 60 * 1000;
  }

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    setFullName(firstDefined(asString(user.fullName), asString(user.full_name)) ?? "");
    setEmail(firstDefined(asString(user.email)) ?? "");
  }, [user, navigate]);

  const loadBookings = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const result = await api.listBookings();
      setBookings(result.bookings ?? result ?? []);
    } catch (error) {
      setError(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadBookings();
  }, [user, loadBookings]);

  async function updateProfile() {
    try {
      setError(null);
      await api.updateMe({ fullName, email });
      await refreshMe();
    } catch (error) {
      setError(error);
    }
  }

  async function cancelBooking(bookingId: string) {
    try {
      setError(null);
      await api.cancelBooking(bookingId);
      await loadBookings();
    } catch (error) {
      setError(error);
    }
  }

  async function deleteAccount() {
    if (!confirm("Delete your account? This cancels future bookings and removes your user.")) return;
    try {
      setError(null);
      await api.deleteMe();
      logout();
      navigate("/events");
    } catch (error) {
      setError(error);
    }
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="text-2xl font-bold text-slate-900">Account</div>
        <div className="mt-2 text-sm text-slate-600">Manage your profile and bookings.</div>
      </div>

      {hasError && <ErrorBanner error={error} />}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card space-y-3">
          <div className="text-lg font-semibold text-slate-900">Profile</div>
          <div>
            <label className="text-xs text-slate-600">Full name</label>
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} />
          </div>
          <div>
            <label className="text-xs text-slate-600">Email</label>
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="flex gap-2">
            <button className="primary" onClick={updateProfile}>Save</button>
            <button className="danger" onClick={deleteAccount}>Delete account</button>
          </div>
        </div>

        <div className="card">
          <div className="text-lg font-semibold text-slate-900">Bookings</div>
          <div className="mt-2 text-sm text-slate-600">Cancel is allowed only if event is more than 24 hours away.</div>

          {isLoading && <div className="mt-3"><Loading label="Loading bookings..." /></div>}

          {!isLoading && bookings && (
            <div className="mt-4 space-y-3">
              {bookings.length === 0 ? (
                <div className="text-slate-600">No bookings found.</div>
              ) : (
                bookings.map((booking) => {
                  const id = firstDefined(asString(booking.id), asString(booking.bookingId)) ?? "";
                  const status = firstDefined(asString(booking.status)) ?? "—";
                  const total = firstDefined(booking.totalPriceCents, booking.total_price_cents);
                  const eventTitle = firstDefined(asString(booking.eventTitle), asString(booking.event?.title), asString(booking.event_title)) ?? "Event";
                  const startsAt = firstDefined(asString(booking.eventStartsAt), asString(booking.event?.startsAt), asString(booking.event_starts_at)) ?? "";
                  const canCancel = status !== "CANCELLED" && canCancelBooking(startsAt);

                  return (
                    <div key={id} className="border border-slate-200 rounded-xl p-4">
                      <div className="flex flex-col md:flex-row md:items-center gap-3">
                        <div className="flex-1">
                          <div className="font-semibold text-slate-900">{eventTitle}</div>
                          <div className="text-sm text-slate-600 mt-1">{formatDateTime(startsAt)}</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <span className="badge">{status}</span>
                            {total !== undefined && <span className="badge">{formatMoneyCents(total)}</span>}
                          </div>
                        </div>
                        {status !== "CANCELLED" && (
                          <div className="flex flex-col items-start gap-1">
                            <button
                              className="secondary"
                              onClick={() => cancelBooking(id)}
                              disabled={!canCancel}
                              title={canCancel ? "Cancel booking" : "Cancellations close 24 hours before the event"}
                            >
                              Cancel
                            </button>
                            {!canCancel && (
                              <div className="text-xs text-slate-400">Cancellation locked within 24 hours.</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
