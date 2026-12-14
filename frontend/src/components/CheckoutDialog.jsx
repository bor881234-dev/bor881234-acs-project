import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalendarDays, CreditCard, Loader2, Lock, MapPin, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, errMsg, formatDateLong, formatEUR, formatHours } from "@/lib/api";

const METHODS = [
  { id: "card", label: "Kartica", icon: CreditCard },
  { id: "apple_pay", label: "Apple Pay", icon: Smartphone },
  { id: "google_pay", label: "Google Pay", icon: Smartphone },
  { id: "mbills", label: "mBills", icon: Smartphone },
];
const PLATE_RE = /^[A-ZČŠŽ]{2}[\s-]?[A-ZČŠŽ0-9]{1,3}[\s-]?[A-ZČŠŽ0-9]{1,4}$/i;

function Row({ icon: Icon, label, value, testId }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
      <div className="flex-1"><p className="text-xs text-slate-500">{label}</p><p className="text-sm font-semibold text-[#0F172A]" data-testid={testId}>{value}</p></div>
    </div>
  );
}

export default function CheckoutDialog({ open, onOpenChange, listing, win, quote }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [plate, setPlate] = useState("");
  const [method, setMethod] = useState("card");
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const plateOk = PLATE_RE.test(plate.trim());

  const pay = async () => {
    setPaying(true);
    setError("");
    await new Promise((r) => setTimeout(r, 1200));
    try {
      const { data } = await api.post("/bookings", { listing_id: listing.id, ...win, vehicle_plate: plate.trim(), payment_method: method });
      toast.success("Plačilo uspešno. Rezervacija je potrjena!");
      navigate(`/rezervacije/${data.id}/potrditev`);
    } catch (e) {
      setError(errMsg(e));
      setPaying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!paying) { onOpenChange(o); if (!o) setStep(1); } }}>
      <DialogContent className="z-[1300] max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-lg" data-testid="checkout-dialog">
        <DialogHeader>
          <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Korak {step} od 2</p>
          <DialogTitle className="font-display text-2xl text-[#14213D]">{step === 1 ? "Preglej rezervacijo" : "Plačilo"}</DialogTitle>
          <DialogDescription>{step === 1 ? "Preveri podatke, preden nadaljuješ s plačilom." : "Simulirano plačilo – pravi denar ne bo bremenjen."}</DialogDescription>
        </DialogHeader>

        {step === 1 ? (
          <div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 px-4">
              <Row icon={MapPin} label="Lokacija" value={`${listing.name}, ${listing.address}`} testId="checkout-location" />
              <Row icon={CalendarDays} label="Termin" value={`${formatDateLong(win.date)}, ${win.start}–${win.end} (${formatHours(quote.hours)})`} testId="checkout-period" />
            </div>
            <label className="mt-5 block">
              <span className="text-sm font-semibold text-[#14213D]">Registrska številka vozila</span>
              <input value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="npr. LJ AB-123" className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-2.5 font-semibold uppercase tracking-wider outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20" data-testid="checkout-plate-input" />
              {plate && !plateOk && <span className="mt-1 block text-xs text-red-600" data-testid="checkout-plate-error">Vnesite veljavno registrsko številko (npr. LJ AB-123).</span>}
            </label>
            <PriceBox quote={quote} />
            <button disabled={!plateOk} onClick={() => setStep(2)} className="mt-5 w-full rounded-full bg-[#14213D] py-3 font-semibold text-white transition-colors hover:bg-[#0E172C] disabled:bg-slate-300" data-testid="checkout-continue-button">Nadaljuj na plačilo</button>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-2 gap-2">
              {METHODS.map((m) => (
                <button key={m.id} onClick={() => setMethod(m.id)} className={`flex items-center gap-2 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-colors ${method === m.id ? "border-[#22C55E] bg-[#DCFCE7]/50 text-[#14213D]" : "border-slate-200 text-slate-600 hover:border-slate-300"}`} data-testid={`payment-method-${m.id}`}>
                  <m.icon className="h-4 w-4" />{m.label}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#14213D] to-[#1f3360] p-5 text-white shadow-lg" data-testid="mock-card">
              <div className="flex justify-between text-xs text-slate-300"><span>DEMO PLAČILO</span><span>PARKLY PAY</span></div>
              <p className="mt-6 font-mono text-lg tracking-[0.2em]">•••• •••• •••• 4242</p>
              <p className="mt-3 text-xs text-slate-300">Podatkov plačilnih kartic ne zbiramo in ne shranjujemo.</p>
            </div>
            <PriceBox quote={quote} />
            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700" data-testid="checkout-error">{error}</p>}
            <div className="mt-5 flex gap-2">
              <button disabled={paying} onClick={() => setStep(1)} className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50" data-testid="checkout-back-button">Nazaj</button>
              <button disabled={paying} onClick={pay} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#22C55E] py-3 font-display font-bold text-white shadow-md transition-[background-color,transform] hover:bg-[#16A34A] active:scale-95 disabled:opacity-80" data-testid="checkout-pay-button">
                {paying ? <><Loader2 className="h-4 w-4 animate-spin" />Obdelujem plačilo…</> : <><Lock className="h-4 w-4" />Plačaj {formatEUR(quote.total)}</>}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PriceBox({ quote }) {
  return (
    <div className="mt-5 space-y-1.5 rounded-2xl bg-slate-50 p-4 text-sm">
      <div className="flex justify-between text-slate-600"><span>Urna postavka</span><span>{formatEUR(quote.price_per_hour)} / uro</span></div>
      <div className="flex justify-between text-slate-600"><span>Trajanje</span><span>{formatHours(quote.hours)}</span></div>
      <div className="flex justify-between text-slate-600"><span>Storitvena provizija</span><span>{formatEUR(quote.service_fee)}</span></div>
      <div className="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-extrabold text-[#14213D]"><span>Skupaj za plačilo</span><span data-testid="checkout-total">{formatEUR(quote.total)}</span></div>
    </div>
  );
}
