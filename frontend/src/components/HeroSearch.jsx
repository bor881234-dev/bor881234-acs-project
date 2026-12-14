import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Search } from "lucide-react";
import DateTimeFields from "@/components/DateTimeFields";
import { defaultWindow } from "@/lib/api";

export default function HeroSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [win, setWin] = useState(defaultWindow());
  const submit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams({ ...win, ...(q.trim() ? { q: q.trim() } : {}) });
    navigate(`/iskanje?${params}`);
  };
  return (
    <form onSubmit={submit} className="rounded-3xl bg-white p-3 shadow-[0_24px_60px_-20px_rgba(20,33,61,0.45)] sm:p-4" data-testid="hero-search-form">
      <label className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#22C55E]/40">
        <MapPin className="h-5 w-5 shrink-0 text-[#22C55E]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Kam greš? npr. Bežigrad, BTC, Slovenska cesta"
          className="w-full bg-transparent text-base font-medium text-[#0F172A] outline-none placeholder:text-slate-400"
          data-testid="hero-location-input"
          aria-label="Lokacija"
        />
      </label>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <DateTimeFields value={win} onChange={setWin} prefix="hero" />
        <button type="submit" className="flex items-center justify-center gap-2 rounded-2xl bg-[#22C55E] px-6 py-3 font-display font-bold text-white shadow-md transition-[background-color,transform] hover:bg-[#16A34A] active:scale-95" data-testid="hero-search-submit">
          <Search className="h-5 w-5" /> Poišči parkirišče
        </button>
      </div>
    </form>
  );
}
