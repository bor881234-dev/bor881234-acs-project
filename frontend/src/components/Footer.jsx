import { Link, useLocation } from "react-router-dom";
import { Logo } from "@/components/Layout";

const COLS = [
  { title: "Vozniki", links: [["Išči parkirišče", "/iskanje"], ["Moje rezervacije", "/rezervacije"], ["Kako deluje", "/#kako-deluje"]] },
  { title: "Lastniki", links: [["Oddaj parkirno mesto", "/lastnik/novo"], ["Nadzorna plošča", "/lastnik"]] },
  { title: "Račun", links: [["Prijava", "/prijava"], ["Registracija", "/registracija"], ["Profil", "/profil"]] },
];

export default function Footer() {
  const { pathname } = useLocation();
  if (pathname === "/iskanje") return null;
  return (
    <footer className="bg-[#14213D] text-slate-300" data-testid="site-footer">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-5 lg:px-8">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
            Zasebna parkirna mesta v Ljubljani, rezervirana vnaprej. Manj krožnega iskanja, več časa zate.
          </p>
          <p className="mt-6 inline-flex rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">Študijski projekt EMP · plačila so simulirana</p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">{c.title}</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {c.links.map(([label, to]) => (
                <li key={to}><Link to={to} className="transition-colors hover:text-[#22C55E]">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Parkly · Ljubljana, Slovenija</span>
          <span>Zemljevidi © OpenStreetMap</span>
        </div>
      </div>
    </footer>
  );
}
