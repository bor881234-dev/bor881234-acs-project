import { Link } from "react-router-dom";
import { BatteryCharging, Cctv, MapPin } from "lucide-react";
import { FEATURE_LABELS, TYPE_COLORS, TYPE_LABELS, formatEUR, imgUrl } from "@/lib/api";

export function TypeBadge({ type }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${TYPE_COLORS[type]}`}>{TYPE_LABELS[type]}</span>;
}

export function DemoBadge() {
  return <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 backdrop-blur">Demo ponudba</span>;
}

export default function ListingCard({ listing, active, onSelect, linkSearch = "", compact }) {
  const l = listing;
  return (
    <div
      onClick={() => onSelect?.(l.id)}
      onMouseEnter={() => onSelect?.(l.id, true)}
      className={`group relative flex h-full cursor-pointer overflow-hidden rounded-2xl border bg-white transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg ${active ? "border-[#22C55E] shadow-lg ring-2 ring-[#22C55E]/20" : "border-slate-200/80 shadow-sm"} ${compact ? "" : "flex-col"}`}
      data-testid={`listing-card-${l.id}`}
    >
      <div className={`relative overflow-hidden bg-slate-100 ${compact ? "w-36 shrink-0 sm:w-44" : "aspect-[16/10]"}`}>
        {l.photos?.[0] && <img src={imgUrl(l.photos[0])} alt={l.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
        {l.is_demo && <div className="absolute left-2 top-2"><DemoBadge /></div>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-2">
          <TypeBadge type={l.type} />
          <span className="text-xs font-semibold text-slate-500">{l.district}</span>
          {l.distance_km !== undefined && <span className="text-xs text-slate-400">· {l.distance_km.toFixed(1).replace(".", ",")} km</span>}
        </div>
        <h3 className="mt-2 line-clamp-1 font-display text-base font-bold text-[#0F172A]">{l.name}</h3>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-3.5 w-3.5" />{l.address}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {l.features.includes("ev_charging") && <span className="flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]"><BatteryCharging className="h-3 w-3" />{FEATURE_LABELS.ev_charging}</span>}
          {l.features.includes("cameras") && <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600"><Cctv className="h-3 w-3" />{FEATURE_LABELS.cameras}</span>}
        </div>
        <div className="mt-auto flex items-end justify-between pt-3">
          <p><span className="font-display text-lg font-extrabold text-[#14213D]">{formatEUR(l.price_per_hour)}</span><span className="text-sm text-slate-500"> / uro</span></p>
          <Link to={`/parkirisce/${l.id}${linkSearch}`} onClick={(e) => e.stopPropagation()} className="rounded-full bg-[#14213D] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#22C55E]" data-testid={`listing-card-view-${l.id}`}>
            Podrobnosti
          </Link>
        </div>
      </div>
    </div>
  );
}
