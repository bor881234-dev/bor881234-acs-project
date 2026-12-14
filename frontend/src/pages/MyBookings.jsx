import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CalendarClock, CalendarX, History, Navigation } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EmptyState, ErrorState, Spinner } from "@/components/States";
import { PAYMENT_LABELS, PAYMENT_STATUS, api, directionsUrl, errMsg, formatDate, formatDateLong, formatEUR, formatHours, imgUrl } from "@/lib/api";

export const PHASE = {
  upcoming: ["Prihajajoča", "bg-blue-50 text-blue-700"],
  active: ["V teku", "bg-[#DCFCE7] text-[#15803D]"],
  completed: ["Zaključena", "bg-slate-100 text-slate-600"],
  cancelled: ["Preklicana", "bg-red-50 text-red-700"],
};

export const PhaseBadge = ({ phase }) => <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${PHASE[phase][1]}`}>{PHASE[phase][0]}</span>;

function Details({ b, open, onOpenChange }) {
  const rows = [
    ["Lokacija", `${b.listing_name}, ${b.listing_address}`], ["Datum", formatDateLong(b.date)], ["Čas", `${b.start_time}–${b.end_time} (${formatHours(b.hours)})`],
    ["Vozilo", b.vehicle_plate], ["Urna postavka", `${formatEUR(b.price_per_hour)} / uro`], ["Vmesni znesek", formatEUR(b.subtotal)],
    ["Provizija", formatEUR(b.service_fee)], ["Skupaj", formatEUR(b.total)], ["Način plačila", PAYMENT_LABELS[b.payment.method]],
    ["Status plačila", PAYMENT_STATUS[b.payment.status]], ["ID transakcije", b.payment.transaction_id],
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[1300] rounded-3xl sm:max-w-md" data-testid={`booking-details-dialog-${b.id}`}>
        <DialogHeader><DialogTitle className="font-display text-[#14213D]">Podrobnosti rezervacije</DialogTitle><DialogDescription>Št. {b.id.slice(-8).toUpperCase()}</DialogDescription></DialogHeader>
        <div className="divide-y divide-slate-100">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2 text-sm"><span className="text-slate-500">{k}</span><span className="text-right font-semibold">{v}</span></div>)}</div>
      </DialogContent>
    </Dialog>
  );
}

function BookingItem({ b, onCancel }) {
  const [details, setDetails] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:flex-row" data-testid={`booking-item-${b.id}`}>
      <img src={imgUrl(b.listing_photo)} alt="" className="h-36 w-full object-cover sm:h-auto sm:w-48" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <PhaseBadge phase={b.phase} />
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${b.payment.status === "paid" ? "bg-[#DCFCE7] text-[#15803D]" : "bg-amber-50 text-amber-700"}`} data-testid={`booking-payment-status-${b.id}`}>{PAYMENT_STATUS[b.payment.status]}</span>
        </div>
        <h3 className="mt-2 font-display text-lg font-bold text-[#14213D]">{b.listing_name}</h3>
        <p className="text-sm text-slate-500">{b.listing_address}</p>
        <p className="mt-2 text-sm font-semibold text-[#0F172A]" data-testid={`booking-period-${b.id}`}>{formatDate(b.date)} · {b.start_time}–{b.end_time}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-auto font-display text-lg font-extrabold text-[#14213D]">{formatEUR(b.total)}</span>
          <button onClick={() => setDetails(true)} className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" data-testid={`booking-details-btn-${b.id}`}>Podrobnosti</button>
          <a href={directionsUrl(b.lat, b.lng)} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full bg-[#14213D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0E172C]" data-testid={`booking-directions-${b.id}`}><Navigation className="h-3 w-3" />Navodila za pot</a>
          {b.can_cancel && <button onClick={() => setConfirm(true)} className="rounded-full px-4 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50" data-testid={`booking-cancel-btn-${b.id}`}>Prekliči</button>}
        </div>
      </div>
      <Details b={b} open={details} onOpenChange={setDetails} />
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="z-[1300] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Preklic rezervacije?</AlertDialogTitle>
            <AlertDialogDescription>Rezervacija za {b.listing_name} ({formatDate(b.date)}, {b.start_time}–{b.end_time}) bo preklicana, znesek {formatEUR(b.total)} pa simulirano vrnjen.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-dialog-dismiss">Ne, obdrži</AlertDialogCancel>
            <AlertDialogAction onClick={() => onCancel(b.id)} className="bg-red-600 hover:bg-red-700" data-testid="cancel-dialog-confirm">Da, prekliči</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function MyBookings() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = () => api.get("/bookings/me").then((r) => setItems(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    try {
      await api.post(`/bookings/${id}/cancel`);
      toast.success("Rezervacija je preklicana. Znesek bo vrnjen.");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  if (error) return <div className="px-4 py-20"><ErrorState text={error} onRetry={load} /></div>;
  if (!items) return <Spinner />;
  const groups = {
    upcoming: items.filter((b) => ["upcoming", "active"].includes(b.phase)).reverse(),
    history: items.filter((b) => b.phase === "completed"),
    cancelled: items.filter((b) => b.phase === "cancelled"),
  };
  const empty = {
    upcoming: [CalendarClock, "Ni prihajajočih rezervacij", "Poišči parkirno mesto in ga rezerviraj v nekaj klikih."],
    history: [History, "Zgodovina je prazna", "Tu bodo prikazane zaključene rezervacije."],
    cancelled: [CalendarX, "Ni preklicanih rezervacij", "Odlično, vse rezervacije so ostale v veljavi."],
  };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6" data-testid="my-bookings-page">
      <h1 className="text-3xl font-extrabold tracking-tight text-[#14213D] sm:text-4xl">Moje rezervacije</h1>
      <p className="mt-2 text-slate-500">Preglej prihajajoče termine, zgodovino in status plačil.</p>
      <Tabs defaultValue="upcoming" className="mt-8">
        <TabsList className="rounded-full bg-slate-100 p-1">
          <TabsTrigger value="upcoming" className="rounded-full" data-testid="tab-upcoming">Prihajajoče ({groups.upcoming.length})</TabsTrigger>
          <TabsTrigger value="history" className="rounded-full" data-testid="tab-history">Pretekle ({groups.history.length})</TabsTrigger>
          <TabsTrigger value="cancelled" className="rounded-full" data-testid="tab-cancelled">Preklicane ({groups.cancelled.length})</TabsTrigger>
        </TabsList>
        {Object.entries(groups).map(([k, list]) => (
          <TabsContent key={k} value={k} className="mt-6 space-y-4">
            {list.length ? list.map((b) => <BookingItem key={b.id} b={b} onCancel={cancel} />) : (
              <EmptyState icon={empty[k][0]} title={empty[k][1]} text={empty[k][2]} action={k === "upcoming" ? "Poišči parkirišče" : null} to="/iskanje" testId={`empty-${k}`} />
            )}
          </TabsContent>
        ))}
      </Tabs>
      <p className="mt-8 text-center text-xs text-slate-400">Preklic je mogoč najkasneje 1 uro pred začetkom. <Link to="/iskanje" className="underline">Nova rezervacija</Link></p>
    </div>
  );
}
