import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { List, Map as MapIcon, ParkingSquare, Search as SearchIcon, SlidersHorizontal, X } from "lucide-react";
import ListingCard, { TypeBadge } from "@/components/ListingCard";
import DateTimeFields from "@/components/DateTimeFields";
import { BaseMap, PriceMarkers } from "@/components/ParkingMap";
import { EmptyState } from "@/components/States";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FEATURE_LABELS, TYPE_LABELS, api, defaultWindow, errMsg, formatEUR, geocode, imgUrl } from "@/lib/api";

const chip = (on) => `rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${on ? "border-[#14213D] bg-[#14213D] text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"}`;

function Filters({ params, update }) {
  const types = (params.get("type") || "").split(",").filter(Boolean);
  const feats = (params.get("features") || "").split(",").filter(Boolean);
  const maxPrice = Number(params.get("max_price") || 5);
  const toggle = (key, list, v) => update({ [key]: (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).join(",") });
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" data-testid="search-filters">
      {Object.entries(TYPE_LABELS).map(([k, label]) => (
        <button key={k} onClick={() => toggle("type", types, k)} className={chip(types.includes(k))} data-testid={`filter-type-${k}`}>{label}</button>
      ))}
      <Popover>
        <PopoverTrigger className={chip(params.get("max_price"))} data-testid="filter-price-trigger">
          {params.get("max_price") ? `Do ${formatEUR(maxPrice)} / h` : "Cena"}
        </PopoverTrigger>
        <PopoverContent className="z-[1300] w-64">
          <p className="text-sm font-semibold text-[#14213D]">Najvišja cena na uro: {formatEUR(maxPrice)}</p>
          <Slider className="mt-4" min={0.5} max={5} step={0.5} value={[maxPrice]} onValueChange={([v]) => update({ max_price: v >= 5 ? "" : String(v) })} data-testid="filter-price-slider" />
        </PopoverContent>
      </Popover>
      {["ev_charging", "cameras", "access_24_7"].map((f) => (
        <button key={f} onClick={() => toggle("features", feats, f)} className={chip(feats.includes(f))} data-testid={`filter-feature-${f}`}>{FEATURE_LABELS[f]}</button>
      ))}
      {(types.length || feats.length || params.get("max_price")) ? (
        <button onClick={() => update({ type: "", features: "", max_price: "" })} className="flex items-center gap-1 whitespace-nowrap px-2 text-xs font-semibold text-slate-500 hover:text-red-600" data-testid="filter-clear"><X className="h-3 w-3" />Počisti</button>
      ) : null}
    </div>
  );
}

function MapPreview({ listing, linkSearch, onClose }) {
  return (
    <div className="absolute inset-x-3 bottom-20 z-[1000] mx-auto flex max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl lg:bottom-6" data-testid="map-preview-card">
      <img src={imgUrl(listing.photos[0])} alt={listing.name} className="w-28 object-cover" />
      <div className="flex-1 p-3">
        <TypeBadge type={listing.type} />
        <p className="mt-1 line-clamp-1 font-display font-bold text-[#14213D]">{listing.name}</p>
        <p className="line-clamp-1 text-xs text-slate-500">{listing.address}</p>
        <div className="mt-2 flex items-center justify-between">
          <span className="font-display font-extrabold text-[#14213D]">{formatEUR(listing.price_per_hour)} <span className="text-xs font-medium text-slate-500">/ uro</span></span>
          <Link to={`/parkirisce/${listing.id}${linkSearch}`} className="rounded-full bg-[#22C55E] px-3 py-1 text-xs font-semibold text-white hover:bg-[#16A34A]" data-testid="map-preview-open">Rezerviraj</Link>
        </div>
      </div>
      <button onClick={onClose} className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-500 hover:text-slate-900" data-testid="map-preview-close" aria-label="Zapri"><X className="h-4 w-4" /></button>
    </div>
  );
}

export default function Search() {
  const [params, setParams] = useSearchParams();
  const def = useMemo(defaultWindow, []);
  const win = { date: params.get("date") || def.date, start: params.get("start") || def.start, end: params.get("end") || def.end };
  const [q, setQ] = useState(params.get("q") || "");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [fly, setFly] = useState(null);
  const [mobileView, setMobileView] = useState("list");
  const listRef = useRef(null);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ ...win, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const key = params.toString();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setData(null);
      setError("");
      const query = { ...Object.fromEntries(params), ...win };
      let center = null;
      if (query.q) {
        center = await geocode(`${query.q}, Ljubljana`).catch(() => null);
        if (center) Object.assign(query, center);
      }
      try {
        const r = await api.get("/listings", { params: query });
        if (cancelled) return;
        setData(r.data);
        const first = r.data.results[0];
        if (r.data.matched_by === "distance" && center) setFly([center.lat, center.lng]);
        else if (first && query.q) setFly([first.lat, first.lng]);
      } catch (e) {
        if (!cancelled) { setError(errMsg(e)); setData({ results: [] }); }
      }
    })();
    return () => { cancelled = true; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const results = data?.results || [];
  const selectedListing = results.find((l) => l.id === selected);
  const linkSearch = `?date=${win.date}&start=${win.start}&end=${win.end}`;

  const select = (id, hover) => {
    setSelected(id);
    const l = results.find((x) => x.id === id);
    if (l && !hover) setFly([l.lat, l.lng]);
  };
  const selectFromMap = (id) => {
    setSelected(id);
    document.querySelector(`[data-testid="listing-card-${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col lg:flex-row" data-testid="search-page">
      <div className={`flex w-full flex-col lg:w-[52%] xl:w-[48%] ${mobileView === "map" ? "hidden lg:flex" : "flex"}`}>
        <div className="space-y-3 border-b border-slate-200 bg-white p-4 sm:px-6">
          <form onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }} className="flex gap-2">
            <label className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-[#22C55E]">
              <SearchIcon className="h-4 w-4 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lokacija ali naslov v Ljubljani" className="w-full bg-transparent py-2.5 text-sm outline-none" data-testid="search-location-input" />
              {q && <button type="button" onClick={() => { setQ(""); update({ q: "" }); }} aria-label="Počisti" data-testid="search-location-clear"><X className="h-4 w-4 text-slate-400" /></button>}
            </label>
            <button className="rounded-xl bg-[#22C55E] px-4 text-sm font-semibold text-white hover:bg-[#16A34A]" data-testid="search-submit">Išči</button>
          </form>
          <DateTimeFields value={win} onChange={(w) => update(w)} prefix="search" layout="grid grid-cols-3 gap-2" />
          <div className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" /><Filters params={params} update={update} /></div>
        </div>
        <div ref={listRef} className="flex-1 overflow-y-auto p-4 pb-24 sm:px-6 lg:pb-6">
          <p className="mb-4 text-sm text-slate-500" data-testid="search-results-count">
            {data ? <><b className="text-[#14213D]">{results.length}</b> {results.length === 1 ? "prosto mesto" : "prostih mest"} v izbranem terminu{data.matched_by === "distance" && " v bližini iskane lokacije"}</> : "Iščem prosta mesta…"}
          </p>
          {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700" data-testid="search-error">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {!data && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
            {data && results.map((l) => <ListingCard key={l.id} listing={l} active={l.id === selected} onSelect={select} linkSearch={linkSearch} />)}
          </div>
          {data && !results.length && !error && (
            <EmptyState icon={ParkingSquare} title="Ni najdenih parkirišč za izbrane filtre." text="Poskusi z drugim terminom, širšo lokacijo ali odstrani nekaj filtrov." />
          )}
        </div>
      </div>
      <div className={`relative flex-1 ${mobileView === "list" ? "hidden lg:block" : "block"}`} data-testid="search-map">
        <BaseMap flyTo={fly} flyZoom={15}>
          <PriceMarkers listings={results} selectedId={selected} onSelect={selectFromMap} label={(l) => formatEUR(l.price_per_hour)} />
        </BaseMap>
        {selectedListing && <MapPreview listing={selectedListing} linkSearch={linkSearch} onClose={() => setSelected(null)} />}
      </div>
      <button
        onClick={() => setMobileView(mobileView === "list" ? "map" : "list")}
        className="fixed bottom-5 left-1/2 z-[1050] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#14213D] px-5 py-3 text-sm font-semibold text-white shadow-xl lg:hidden"
        data-testid="mobile-view-toggle"
      >
        {mobileView === "list" ? <><MapIcon className="h-4 w-4" />Zemljevid</> : <><List className="h-4 w-4" />Seznam</>}
      </button>
    </div>
  );
}
