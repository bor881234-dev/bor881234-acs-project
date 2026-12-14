import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, BatteryCharging, Cctv, Clock3, DoorClosed, Lightbulb, MapPin, MoveHorizontal, ShieldCheck, Sun } from "lucide-react";
import BookingWidget from "@/components/BookingWidget";
import { DemoBadge, TypeBadge } from "@/components/ListingCard";
import { BaseMap, Marker, pinIcon } from "@/components/ParkingMap";
import { ErrorState, Spinner } from "@/components/States";
import { FEATURE_LABELS, WEEKDAYS, api, defaultWindow, errMsg, formatDate, imgUrl } from "@/lib/api";

const FEATURE_ICONS = { ev_charging: BatteryCharging, cameras: Cctv, access_24_7: Clock3, lighting: Lightbulb, wide_spot: MoveHorizontal, gated: DoorClosed };

function Gallery({ photos, name }) {
  const [main, setMain] = useState(0);
  if (!photos.length) return <div className="flex aspect-[16/9] items-center justify-center rounded-3xl bg-slate-200 text-slate-500">Ni fotografij</div>;
  return (
    <div className="grid gap-3 md:grid-cols-[1fr_140px]" data-testid="listing-gallery">
      <img src={imgUrl(photos[main])} alt={name} className="aspect-[16/10] w-full rounded-3xl object-cover" />
      {photos.length > 1 && (
        <div className="flex gap-3 md:flex-col">
          {photos.map((p, i) => (
            <button key={p} onClick={() => setMain(i)} className={`overflow-hidden rounded-2xl ring-2 transition-[box-shadow] ${i === main ? "ring-[#22C55E]" : "ring-transparent"}`} data-testid={`gallery-thumb-${i}`}>
              <img src={imgUrl(p)} alt="" className="aspect-[4/3] w-24 object-cover md:w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Schedule({ availability }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" data-testid="listing-schedule">
      {availability.map((d) => (
        <div key={d.weekday} className="flex justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm">
          <span className="font-semibold text-[#14213D]">{WEEKDAYS[d.weekday]}</span>
          <span className={d.enabled ? "text-slate-600" : "text-slate-400"}>{d.enabled ? (d.start === "00:00" && d.end === "24:00" ? "Ves dan" : `${d.start}–${d.end}`) : "Ni na voljo"}</span>
        </div>
      ))}
    </div>
  );
}

export default function ListingDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");
  const initial = useMemo(() => {
    const d = defaultWindow();
    return { date: params.get("date") || d.date, start: params.get("start") || d.start, end: params.get("end") || d.end };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = () => { setError(""); api.get(`/listings/${id}`).then((r) => setListing(r.data)).catch((e) => setError(errMsg(e))); };
  useEffect(load, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="px-4 py-20"><ErrorState text={error} onRetry={load} /></div>;
  if (!listing) return <Spinner />;
  const l = listing;
  const since = l.owner.member_since ? new Date(l.owner.member_since).getFullYear() : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" data-testid="listing-detail-page">
      <Link to="/iskanje" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-[#14213D]" data-testid="back-to-search"><ArrowLeft className="h-4 w-4" />Nazaj na iskanje</Link>
      <div className="mt-4 flex flex-wrap items-center gap-2"><TypeBadge type={l.type} />{l.is_demo && <DemoBadge />}<span className="text-sm font-semibold text-slate-500">{l.district}, {l.city}</span></div>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#14213D] sm:text-4xl" data-testid="listing-title">{l.name}</h1>
      <p className="mt-2 flex items-center gap-1.5 text-slate-500" data-testid="listing-address"><MapPin className="h-4 w-4" />{l.address}, {l.city}</p>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-10">
          <Gallery photos={l.photos} name={l.name} />
          {l.is_demo && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800" data-testid="demo-notice">To je demonstracijska ponudba za študijski projekt in ni preverjena resnična ponudba.</p>}
          <section>
            <h2 className="text-lg font-bold text-[#14213D]">Opis</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600" data-testid="listing-description">{l.description}</p>
          </section>
          {l.features.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-[#14213D]">Oprema</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {l.features.map((f) => { const Icon = FEATURE_ICONS[f] || Sun; return <span key={f} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#14213D]" data-testid={`feature-${f}`}><Icon className="h-4 w-4 text-[#22C55E]" />{FEATURE_LABELS[f]}</span>; })}
              </div>
            </section>
          )}
          <section>
            <h2 className="text-lg font-bold text-[#14213D]">Razpoložljivost</h2>
            <div className="mt-3"><Schedule availability={l.availability} /></div>
            {l.booked_slots.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-slate-600">Že zasedeni termini (naslednjih 14 dni):</p>
                <div className="mt-2 flex flex-wrap gap-2" data-testid="booked-slots">
                  {l.booked_slots.map((b, i) => <span key={i} className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">{formatDate(b.date)} · {b.start_time}–{b.end_time}</span>)}
                </div>
              </div>
            )}
          </section>
          <section>
            <h2 className="text-lg font-bold text-[#14213D]">Lokacija</h2>
            <div className="mt-3 h-72 overflow-hidden rounded-3xl border border-slate-200" data-testid="listing-map">
              <BaseMap center={[l.lat, l.lng]} zoom={16} scrollWheelZoom={false}><Marker position={[l.lat, l.lng]} icon={pinIcon} /></BaseMap>
            </div>
          </section>
          <section className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6" data-testid="owner-info">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#14213D] font-display text-xl font-bold text-white">{l.owner.name[0]}</span>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Lastnik</p>
              <p className="font-display text-lg font-bold text-[#14213D]">{l.owner.name}</p>
              <p className="text-sm text-slate-500">{since && `Na Parklyju od ${since} · `}{l.owner.listings_count} {l.owner.listings_count === 1 ? "parkirno mesto" : "parkirnih mest"}</p>
            </div>
            <ShieldCheck className="h-7 w-7 text-[#22C55E]" />
          </section>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><BookingWidget listing={l} initial={initial} /></aside>
      </div>
    </div>
  );
}
