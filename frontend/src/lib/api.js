import axios from "axios";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export const api = axios.create({ baseURL: `${BACKEND_URL}/api`, withCredentials: true });

let refreshing = null;
api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const cfg = error.config;
    const url = cfg?.url || "";
    if (error.response?.status === 401 && !cfg._retry && !url.startsWith("/auth/")) {
      cfg._retry = true;
      try {
        refreshing = refreshing || api.post("/auth/refresh");
        await refreshing;
        refreshing = null;
        return api(cfg);
      } catch (e) {
        refreshing = null;
      }
    }
    if (error.response?.status === 401 && url === "/auth/me" && !cfg._retry) {
      cfg._retry = true;
      try {
        await api.post("/auth/refresh");
        return api(cfg);
      } catch (e) {
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export function errMsg(e, fallback = "Prišlo je do napake. Poskusite znova.") {
  const detail = e?.response?.data?.detail;
  if (!detail) return e?.response ? fallback : "Povezava s strežnikom ni uspela.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d?.msg?.replace(/^Value error, /, "") || "").filter(Boolean).join(" ");
  return detail.msg || fallback;
}

export const imgUrl = (p) => (p && p.startsWith("/api") ? `${BACKEND_URL}${p}` : p);

const eur = new Intl.NumberFormat("sl-SI", { style: "currency", currency: "EUR" });
export const formatEUR = (v) => eur.format(Number(v || 0));

export const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
};

export const formatDateLong = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("sl-SI", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
};

export const formatHours = (h) => {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
};

export const TYPE_LABELS = { outdoor: "Zunanje", covered: "Pokrito", garage: "Garaža" };
export const TYPE_COLORS = {
  outdoor: "bg-amber-100 text-amber-800",
  covered: "bg-violet-100 text-violet-800",
  garage: "bg-blue-100 text-blue-800",
};
export const FEATURE_LABELS = {
  ev_charging: "EV polnilnica",
  cameras: "Video nadzor",
  access_24_7: "Dostop 24/7",
  lighting: "Razsvetljava",
  wide_spot: "Široko mesto",
  gated: "Zaprto dvorišče",
};
export const WEEKDAYS = ["Ponedeljek", "Torek", "Sreda", "Četrtek", "Petek", "Sobota", "Nedelja"];
export const PAYMENT_LABELS = { card: "Kartica (demo)", apple_pay: "Apple Pay (demo)", google_pay: "Google Pay (demo)", mbills: "mBills (demo)" };
export const PAYMENT_STATUS = { paid: "Plačano", refunded: "Vrnjeno", pending: "V obdelavi" };

export const TIME_OPTIONS = Array.from({ length: 49 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

export const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function ljNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Ljubljana" }));
}

export function defaultWindow() {
  const now = ljNow();
  let start = now.getHours() + 1;
  const day = new Date(now);
  if (start > 20) {
    day.setDate(day.getDate() + 1);
    start = 9;
  }
  const pad = (h) => `${String(h).padStart(2, "0")}:00`;
  return { date: toISODate(day), start: pad(start), end: pad(start + 2) };
}

export const directionsUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export async function geocode(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=si&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "Accept-Language": "sl" } });
  const data = await res.json();
  return data[0] ? { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) } : null;
}

export const LJ_CENTER = [46.0569, 14.5058];
