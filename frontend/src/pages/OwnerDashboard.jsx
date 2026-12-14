import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalendarCheck, Coins, Eye, ParkingSquare, Pencil, Plus, Trash2, TrendingUp, Wallet } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { TypeBadge } from "@/components/ListingCard";
import { EmptyState, ErrorState, Spinner } from "@/components/States";
import { PhaseBadge } from "@/pages/MyBookings";
import { api, errMsg, formatDate, formatEUR, imgUrl } from "@/lib/api";

function Stat({ icon: Icon, label, value, testId, accent }) {
  return (
    <div className={`rounded-3xl p-5 ${accent ? "bg-[#14213D] text-white" : "border border-slate-200 bg-white"}`}>
      <Icon className={`h-5 w-5 ${accent ? "text-[#22C55E]" : "text-slate-400"}`} />
      <p className={`mt-4 text-xs font-semibold uppercase tracking-wider ${accent ? "text-slate-300" : "text-slate-500"}`}>{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold ${accent ? "text-white" : "text-[#14213D]"}`} data-testid={testId}>{value}</p>
    </div>
  );
}

function BookingTable({ rows, testId }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white" data-testid={testId}>
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
          <tr><th className="px-4 py-3">Mesto</th><th className="px-4 py-3">Termin</th><th className="px-4 py-3">Voznik</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Zaslužek</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((b) => (
            <tr key={b.id} data-testid={`owner-booking-row-${b.id}`}>
              <td className="px-4 py-3 font-semibold text-[#14213D]">{b.listing_name}</td>
              <td className="px-4 py-3">{formatDate(b.date)} · {b.start_time}–{b.end_time}</td>
              <td className="px-4 py-3">{b.renter_name} <span className="text-slate-400">· {b.vehicle_plate}</span></td>
              <td className="px-4 py-3"><PhaseBadge phase={b.phase} /></td>
              <td className="px-4 py-3 text-right font-semibold">{formatEUR(b.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const plural = (n) => {
  const m = n % 100;
  if (m === 1) return "rezervacija";
  if (m === 2) return "rezervaciji";
  if (m === 3 || m === 4) return "rezervacije";
  return "rezervacij";
};

function OwnerListing({ l, onDelete }) {
  const navigate = useNavigate();
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" data-testid={`owner-listing-${l.id}`}>
      <img src={imgUrl(l.photos[0])} alt="" className="aspect-[16/9] w-full bg-slate-100 object-cover" />
      <div className="p-4">
        <div className="flex items-center gap-2"><TypeBadge type={l.type} /><span className="text-xs text-slate-500">{l.bookings_count} {plural(l.bookings_count)}</span></div>
        <h3 className="mt-2 line-clamp-1 font-display font-bold text-[#14213D]">{l.name}</h3>
        <p className="line-clamp-1 text-sm text-slate-500">{l.address}</p>
        <div className="mt-3 flex items-center gap-1">
          <span className="mr-auto font-display font-extrabold text-[#14213D]">{formatEUR(l.price_per_hour)}<span className="text-xs font-medium text-slate-500"> / uro</span></span>
          <button onClick={() => navigate(`/parkirisce/${l.id}`)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Ogled" data-testid={`owner-listing-view-${l.id}`}><Eye className="h-4 w-4" /></button>
          <button onClick={() => navigate(`/lastnik/uredi/${l.id}`)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Uredi" data-testid={`owner-listing-edit-${l.id}`}><Pencil className="h-4 w-4" /></button>
          <button onClick={() => onDelete(l)} className="rounded-full p-2 text-red-500 hover:bg-red-50" aria-label="Odstrani" data-testid={`owner-listing-delete-${l.id}`}><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

export default function OwnerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const load = () => api.get("/owner/dashboard").then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const remove = async () => {
    try {
      await api.delete(`/listings/${toDelete.id}`);
      toast.success("Parkirno mesto je odstranjeno.");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
    setToDelete(null);
  };

  if (error) return <div className="px-4 py-20"><ErrorState text={error} onRetry={load} /></div>;
  if (!data) return <Spinner />;
  const s = data.stats;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" data-testid="owner-dashboard-page">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Za lastnike</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#14213D] sm:text-4xl">Nadzorna plošča</h1>
        </div>
        <Link to="/lastnik/novo" className="inline-flex items-center gap-2 self-start rounded-full bg-[#22C55E] px-5 py-3 font-semibold text-white shadow-md transition-[background-color,transform] hover:bg-[#16A34A] active:scale-95" data-testid="owner-add-listing-button"><Plus className="h-4 w-4" />Dodaj novo mesto</Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Wallet} label="Zaslužek (zaključene)" value={formatEUR(s.earnings_completed)} testId="stat-earnings-completed" accent />
        <Stat icon={TrendingUp} label="Pričakovan zaslužek" value={formatEUR(s.earnings_upcoming)} testId="stat-earnings-upcoming" />
        <Stat icon={ParkingSquare} label="Aktivna mesta" value={s.active_listings} testId="stat-active-listings" />
        <Stat icon={CalendarCheck} label="Rezervacije" value={s.total_bookings} testId="stat-total-bookings" />
      </div>
      <Tabs defaultValue="listings" className="mt-10">
        <TabsList className="rounded-full bg-slate-100 p-1">
          <TabsTrigger value="listings" className="rounded-full" data-testid="owner-tab-listings">Moja mesta ({data.listings.length})</TabsTrigger>
          <TabsTrigger value="upcoming" className="rounded-full" data-testid="owner-tab-upcoming">Prihajajoče ({data.upcoming.length})</TabsTrigger>
          <TabsTrigger value="completed" className="rounded-full" data-testid="owner-tab-completed">Zaključene ({data.completed.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="listings" className="mt-6">
          {data.listings.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{data.listings.map((l) => <OwnerListing key={l.id} l={l} onDelete={setToDelete} />)}</div>
          ) : <EmptyState icon={ParkingSquare} title="Še nimaš objavljenih mest" text="Objavi svoje prvo parkirno mesto in začni služiti." action="Dodaj novo mesto" to="/lastnik/novo" testId="owner-empty-listings" />}
        </TabsContent>
        <TabsContent value="upcoming" className="mt-6">
          {data.upcoming.length ? <BookingTable rows={data.upcoming} testId="owner-upcoming-table" /> : <EmptyState icon={CalendarCheck} title="Ni prihajajočih rezervacij" text="Ko bo nekdo rezerviral tvoje mesto, se bo prikazal tukaj." testId="owner-empty-upcoming" />}
        </TabsContent>
        <TabsContent value="completed" className="mt-6">
          {data.completed.length ? <BookingTable rows={data.completed} testId="owner-completed-table" /> : <EmptyState icon={Coins} title="Ni zaključenih rezervacij" text="Zaslužek se obračuna po zaključku rezervacije." testId="owner-empty-completed" />}
        </TabsContent>
      </Tabs>
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="z-[1300] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Odstranim parkirno mesto?</AlertDialogTitle>
            <AlertDialogDescription>»{toDelete?.name}« ne bo več vidno v iskanju. Obstoječe rezervacije ostanejo veljavne.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-dialog-dismiss">Prekliči</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-red-600 hover:bg-red-700" data-testid="delete-dialog-confirm">Odstrani</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
