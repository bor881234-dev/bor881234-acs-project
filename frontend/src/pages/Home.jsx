import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarCheck, CreditCard, Leaf, MapPinned, Search, ShieldCheck, Timer, Wallet } from "lucide-react";
import HeroSearch from "@/components/HeroSearch";
import ListingCard from "@/components/ListingCard";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

const HERO_IMG = "https://static.prod-images.emergentagent.com/jobs/7c3356ef-4be6-4322-8b68-f0f40f5c8c33/images/13f122b37c3e3d3cb5f2dc8b2c46dd8a1a815f5338a115c7e4d2d170458c3b0b.jpeg";

const STEPS = [
  { icon: Search, title: "Poišči", text: "Vpiši lokacijo in čas. Na zemljevidu vidiš samo mesta, ki so takrat res prosta." },
  { icon: CalendarCheck, title: "Rezerviraj", text: "Izberi mesto, preveri skupno ceno in potrdi rezervacijo z varnim plačilom." },
  { icon: MapPinned, title: "Parkiraj", text: "Odpri navodila za pot in parkiraj brez kroženja okoli bloka." },
];

const BENEFITS = [
  { icon: Timer, title: "Brez kroženja", text: "Povprečen voznik v mestu porabi do 15 minut za iskanje prostora." },
  { icon: Wallet, title: "Cena vnaprej", text: "Urna postavka in skupni znesek sta jasna, še preden potrdiš." },
  { icon: ShieldCheck, title: "Zagotovljeno mesto", text: "Ko je termin potrjen, ga nihče drug ne more rezervirati." },
  { icon: Leaf, title: "Manj izpustov", text: "Manj nepotrebne vožnje pomeni čistejši zrak v Ljubljani." },
];

function Featured() {
  const [items, setItems] = useState(null);
  useEffect(() => { api.get("/listings/featured").then((r) => setItems(r.data)).catch(() => setItems([])); }, []);
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" data-testid="featured-section">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Izpostavljeno</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl lg:text-4xl">Priljubljena mesta v Ljubljani</h2>
        </div>
        <Link to="/iskanje" className="group flex items-center gap-1 text-sm font-semibold text-[#14213D]" data-testid="featured-see-all">
          Vsa parkirišča <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items === null
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)
          : items.map((l, i) => <div key={l.id} className="rise h-full" style={{ animationDelay: `${i * 80}ms` }}><ListingCard listing={l} /></div>)}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div data-testid="home-page">
      <section className="relative overflow-hidden bg-[#14213D]">
        <div className="map-grid absolute inset-0" />
        <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#22C55E]/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:px-8 lg:pb-28 lg:pt-20">
          <div>
            <span className="rise inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" /> Zdaj v Ljubljani · kmalu v drugih mestih
            </span>
            <h1 className="rise mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl" style={{ animationDelay: "80ms" }} data-testid="hero-title">
              Parkiraj brez <span className="text-[#22C55E]">skrbi.</span>
            </h1>
            <p className="rise mt-5 max-w-xl text-base text-slate-300 md:text-lg" style={{ animationDelay: "160ms" }} data-testid="hero-subtitle">
              Poišči in rezerviraj svoje parkirno mesto še pred prihodom.
            </p>
            <div className="rise mt-8" style={{ animationDelay: "240ms" }}><HeroSearch /></div>
          </div>
          <div className="rise relative hidden lg:block" style={{ animationDelay: "320ms" }}>
            <img src={HERO_IMG} alt="Ilustracija Ljubljane s parkirnimi mesti" className="h-full max-h-[520px] w-full rounded-[2rem] object-cover shadow-2xl" />
            <div className="absolute -left-6 bottom-10 rounded-2xl bg-white p-4 shadow-xl">
              <p className="text-xs font-semibold text-slate-500">Prosto zdaj · Center</p>
              <p className="font-display text-xl font-extrabold text-[#14213D]">od 1,00 € <span className="text-sm font-semibold text-slate-500">/ uro</span></p>
            </div>
            <div className="absolute -right-4 top-10 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-xl">
              <BadgeCheck className="h-5 w-5 text-[#22C55E]" /><span className="text-sm font-bold text-[#14213D]">Rezervacija potrjena</span>
            </div>
          </div>
        </div>
      </section>

      <section id="kako-deluje" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6 lg:px-8" data-testid="how-it-works-section">
        <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Kako deluje</p>
        <h2 className="mt-2 max-w-xl text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl lg:text-4xl">Tri koraki do mesta, ki te čaka</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="relative rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
              <span className="absolute right-6 top-5 font-display text-6xl font-extrabold text-slate-100">0{i + 1}</span>
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-[#14213D] text-[#22C55E]"><s.icon className="h-6 w-6" /></div>
              <h3 className="relative mt-6 text-xl font-bold text-[#14213D]">{s.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <Featured />

      <section className="bg-white py-20" data-testid="benefits-section">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">Zakaj vnaprej</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#14213D] sm:text-3xl lg:text-4xl">Rezervacija vnaprej je mirnejša pot</h2>
            <p className="mt-4 text-slate-500">Na koncert, k zdravniku ali na službeni sestanek: prideš, parkiraš, greš.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {BENEFITS.map((b) => (
              <div key={b.title} className="rounded-2xl bg-[#F8FAFC] p-6 transition-transform hover:-translate-y-1">
                <b.icon className="h-6 w-6 text-[#22C55E]" />
                <h3 className="mt-4 font-bold text-[#14213D]">{b.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8" data-testid="owner-cta-section">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#22C55E] p-8 sm:p-12 lg:p-16">
          <div className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-[#14213D]/15" />
          <div className="relative max-w-2xl">
            <CreditCard className="h-10 w-10 text-[#14213D]" />
            <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-[#14213D] sm:text-3xl lg:text-4xl">Tvoje mesto stoji prazno? Naj zasluži zate.</h2>
            <p className="mt-4 text-[#14213D]/80">Objavi garažo, dvorišče ali nadstrešek v nekaj minutah. Sam določiš ceno in ure, ko je mesto na voljo.</p>
            <Link to="/lastnik/novo" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#14213D] px-6 py-3 font-semibold text-white transition-[background-color,transform] hover:bg-[#0E172C] active:scale-95" data-testid="owner-cta-button">
              Oddaj parkirno mesto <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
