import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2, LocateFixed } from "lucide-react";
import AvailabilityEditor, { DEFAULT_SCHEDULE } from "@/components/AvailabilityEditor";
import PhotoUploader from "@/components/PhotoUploader";
import { BaseMap, Marker, pinIcon } from "@/components/ParkingMap";
import { ErrorState, Spinner } from "@/components/States";
import { Checkbox } from "@/components/ui/checkbox";
import { FEATURE_LABELS, LJ_CENTER, TYPE_LABELS, api, errMsg, geocode } from "@/lib/api";

const EMPTY = { name: "", address: "", district: "", city: "Ljubljana", lat: null, lng: null, description: "", photos: [], type: "outdoor", price_per_hour: "2.00", features: [], availability: DEFAULT_SCHEDULE };
const inputCls = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[#0F172A] outline-none transition-[border-color,box-shadow] focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20";
const DISTRICTS = ["Center", "Bežigrad", "Vič", "Šiška", "BTC", "Trnovo", "Moste", "Rudnik", "Polje", "Črnuče", "Drugo"];

const Section = ({ title, hint, children }) => (
  <section className="rounded-3xl border border-slate-200 bg-white p-6">
    <h2 className="text-lg font-bold text-[#14213D]">{title}</h2>
    {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

function validate(f) {
  if (f.name.trim().length < 3) return "Naziv mora imeti vsaj 3 znake.";
  if (f.address.trim().length < 3) return "Vnesite naslov.";
  if (f.lat === null) return "Označite lokacijo na zemljevidu.";
  if (!f.photos.length) return "Dodajte vsaj eno fotografijo.";
  const price = Number(String(f.price_per_hour).replace(",", "."));
  if (!(price > 0 && price <= 100)) return "Cena mora biti med 0,01 € in 100 €.";
  if (!f.availability.some((d) => d.enabled)) return "Izberite vsaj en razpoložljiv dan.";
  if (f.availability.some((d) => d.enabled && d.start >= d.end)) return "Preverite urnik: začetni čas mora biti pred končnim.";
  return null;
}

export default function ListingEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(id ? null : EMPTY);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (id) api.get(`/listings/${id}`).then((r) => setForm({ ...r.data, price_per_hour: r.data.price_per_hour.toFixed(2) })).catch((e) => setLoadError(errMsg(e)));
  }, [id]);

  const findAddress = async () => {
    if (!form.address.trim()) return;
    setLocating(true);
    const pos = await geocode(`${form.address}, ${form.city}`).catch(() => null);
    setLocating(false);
    if (pos) setForm((f) => ({ ...f, ...pos }));
    else toast.error("Naslova nismo našli. Lokacijo označite s klikom na zemljevid.");
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(form);
    if (problem) { setError(problem); return; }
    setError("");
    setSaving(true);
    const { name, address, district, city, lat, lng, description, photos, type, features, availability } = form;
    const payload = { name, address, district, city, lat, lng, description, photos, type, features, availability, price_per_hour: Number(String(form.price_per_hour).replace(",", ".")) };
    try {
      const { data } = id ? await api.put(`/listings/${id}`, payload) : await api.post("/listings", payload);
      toast.success(id ? "Spremembe so shranjene." : "Parkirno mesto je objavljeno!");
      navigate(id ? "/lastnik" : `/parkirisce/${data.id}`);
    } catch (err) {
      setError(errMsg(err));
      setSaving(false);
    }
  };

  if (loadError) return <div className="px-4 py-20"><ErrorState text={loadError} /></div>;
  if (!form) return <Spinner />;
  const toggleFeature = (f) => set("features")(form.features.includes(f) ? form.features.filter((x) => x !== f) : [...form.features, f]);

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6" data-testid="listing-editor-page" noValidate>
      <Link to="/lastnik" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-[#14213D]" data-testid="editor-back-link"><ArrowLeft className="h-4 w-4" />Nadzorna plošča</Link>
      <h1 className="text-3xl font-extrabold tracking-tight text-[#14213D] sm:text-4xl">{id ? "Uredi parkirno mesto" : "Dodaj novo parkirno mesto"}</h1>

      <Section title="Osnovni podatki">
        <label className="block text-sm font-semibold text-[#14213D]">Naziv<input value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="npr. Pokrito mesto ob Tivoliju" className={inputCls} data-testid="editor-name-input" /></label>
        <label className="mt-4 block text-sm font-semibold text-[#14213D]">Opis<textarea value={form.description} onChange={(e) => set("description")(e.target.value)} rows={4} placeholder="Kako do mesta, dostop, posebnosti…" className={inputCls} data-testid="editor-description-input" /></label>
        <p className="mt-4 text-sm font-semibold text-[#14213D]">Vrsta parkirnega mesta</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {Object.entries(TYPE_LABELS).map(([k, label]) => (
            <button type="button" key={k} onClick={() => set("type")(k)} className={`rounded-xl border-2 py-3 text-sm font-semibold transition-colors ${form.type === k ? "border-[#22C55E] bg-[#DCFCE7]/50 text-[#14213D]" : "border-slate-200 text-slate-600"}`} data-testid={`editor-type-${k}`}>{label}</button>
          ))}
        </div>
        <label className="mt-4 block text-sm font-semibold text-[#14213D]">Cena na uro (€)<input value={form.price_per_hour} onChange={(e) => set("price_per_hour")(e.target.value)} inputMode="decimal" className={`${inputCls} block max-w-[180px]`} data-testid="editor-price-input" /></label>
        <p className="mt-4 text-sm font-semibold text-[#14213D]">Oprema</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {Object.entries(FEATURE_LABELS).map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium"><Checkbox checked={form.features.includes(k)} onCheckedChange={() => toggleFeature(k)} data-testid={`editor-feature-${k}`} />{label}</label>
          ))}
        </div>
      </Section>

      <Section title="Lokacija" hint="Vnesite naslov in kliknite »Najdi«, nato po potrebi popravite oznako s klikom na zemljevid.">
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <label className="block text-sm font-semibold text-[#14213D]">Naslov
            <div className="flex gap-2">
              <input value={form.address} onChange={(e) => set("address")(e.target.value)} placeholder="Ulica in hišna številka" className={inputCls} data-testid="editor-address-input" />
              <button type="button" onClick={findAddress} className="mt-1.5 flex items-center gap-1 rounded-xl bg-[#14213D] px-4 text-sm font-semibold text-white" data-testid="editor-geocode-button">{locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}Najdi</button>
            </div>
          </label>
          <label className="block text-sm font-semibold text-[#14213D]">Četrt
            <select value={form.district} onChange={(e) => set("district")(e.target.value)} className={inputCls} data-testid="editor-district-select">
              <option value="">Izberi…</option>{DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 h-72 overflow-hidden rounded-2xl border border-slate-200" data-testid="editor-location-map">
          <BaseMap center={form.lat ? [form.lat, form.lng] : LJ_CENTER} zoom={form.lat ? 16 : 13} flyTo={form.lat ? [form.lat, form.lng] : null} onMapClick={(p) => setForm((f) => ({ ...f, lat: p.lat, lng: p.lng }))}>
            {form.lat && <Marker position={[form.lat, form.lng]} icon={pinIcon} />}
          </BaseMap>
        </div>
        <p className="mt-2 text-xs text-slate-500" data-testid="editor-coords">{form.lat ? `Izbrana lokacija: ${form.lat.toFixed(5)}, ${form.lng.toFixed(5)}` : "Lokacija še ni označena."}</p>
      </Section>

      <Section title="Fotografije" hint="Prva fotografija bo naslovna. Največ 10 slik (JPG, PNG, WEBP, do 8 MB)."><PhotoUploader photos={form.photos} onChange={set("photos")} /></Section>
      <Section title="Razpoložljivost" hint="Določite dneve in ure, ko je mesto na voljo za najem."><AvailabilityEditor value={form.availability} onChange={set("availability")} /></Section>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700" data-testid="editor-error">{error}</p>}
      <div className="flex justify-end gap-3">
        <Link to="/lastnik" className="rounded-full border border-slate-200 px-6 py-3 font-semibold text-slate-700 hover:bg-white" data-testid="editor-cancel-button">Prekliči</Link>
        <button disabled={saving} className="flex items-center gap-2 rounded-full bg-[#22C55E] px-8 py-3 font-semibold text-white shadow-md hover:bg-[#16A34A] disabled:opacity-70" data-testid="editor-submit-button">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}{id ? "Shrani spremembe" : "Objavi mesto"}
        </button>
      </div>
    </form>
  );
}
