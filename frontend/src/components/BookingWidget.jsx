import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import DateTimeFields from "@/components/DateTimeFields";
import CheckoutDialog from "@/components/CheckoutDialog";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg, formatEUR, formatHours } from "@/lib/api";

export default function BookingWidget({ listing, initial }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [win, setWin] = useState(initial);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const isOwner = user && user.id === listing.owner_id;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    const t = setTimeout(() => {
      api.post("/bookings/quote", { listing_id: listing.id, ...win })
        .then((r) => !cancelled && setQuote(r.data))
        .catch((e) => { if (!cancelled) { setQuote(null); setError(errMsg(e)); } })
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [listing.id, win.date, win.start, win.end]); // eslint-disable-line react-hooks/exhaustive-deps

  const reserve = () => {
    if (!user) {
      navigate("/prijava", { state: { from: `${location.pathname}?date=${win.date}&start=${win.start}&end=${win.end}` } });
      return;
    }
    setOpen(true);
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60" data-testid="booking-widget">
      <p><span className="font-display text-3xl font-extrabold text-[#14213D]">{formatEUR(listing.price_per_hour)}</span><span className="text-slate-500"> / uro</span></p>
      <div className="mt-5"><DateTimeFields value={win} onChange={setWin} prefix="booking" layout="grid grid-cols-1 gap-3" /></div>
      <div className="mt-5 min-h-[112px] rounded-2xl bg-slate-50 p-4 text-sm" data-testid="booking-price-summary">
        {loading ? (
          <div className="flex h-20 items-center justify-center gap-2 text-slate-500"><Loader2 className="h-4 w-4 animate-spin text-[#22C55E]" />Preverjam razpoložljivost…</div>
        ) : error ? (
          <div className="flex gap-2 text-red-700" data-testid="booking-availability-error"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>
        ) : quote && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 font-semibold text-[#16A34A]" data-testid="booking-available"><span className="h-2 w-2 rounded-full bg-[#22C55E]" />Termin je prost</p>
            <div className="flex justify-between text-slate-600"><span>{formatEUR(quote.price_per_hour)} × {formatHours(quote.hours)}</span><span>{formatEUR(quote.subtotal)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Storitvena provizija</span><span>{formatEUR(quote.service_fee)}</span></div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-extrabold text-[#14213D]"><span>Skupaj</span><span data-testid="booking-total">{formatEUR(quote.total)}</span></div>
          </div>
        )}
      </div>
      <button
        onClick={reserve}
        disabled={!quote || loading || isOwner}
        className="mt-5 w-full rounded-full bg-[#22C55E] py-3.5 font-display font-bold text-white shadow-md transition-[background-color,transform] hover:bg-[#16A34A] active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
        data-testid="booking-reserve-button"
      >
        {isOwner ? "To je vaše parkirno mesto" : user ? "Rezerviraj" : "Prijavi se in rezerviraj"}
      </button>
      <p className="mt-3 text-center text-xs text-slate-500">Brezplačna odpoved do 1 ure pred začetkom.</p>
      {quote && <CheckoutDialog open={open} onOpenChange={setOpen} listing={listing} win={win} quote={quote} />}
    </div>
  );
}
