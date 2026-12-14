import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { CalendarCheck, Car, LayoutDashboard, LogOut, Menu, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Footer from "@/components/Footer";

const NAV = [
  { to: "/iskanje", label: "Išči parkirišče", id: "search" },
  { to: "/#kako-deluje", label: "Kako deluje", id: "how" },
  { to: "/lastnik", label: "Oddaj mesto", id: "owner" },
  { to: "/rezervacije", label: "Moje rezervacije", id: "bookings" },
];

export function Logo({ light }) {
  return (
    <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#14213D] font-display text-lg font-extrabold text-white">
        P<span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#22C55E]" />
      </span>
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-[#14213D]"}`}>parkly</span>
    </Link>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-3 transition-shadow hover:shadow-md" data-testid="user-menu-trigger">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#14213D] text-sm font-bold text-white">{user.name[0]}</span>
        <span className="hidden text-sm font-semibold text-[#14213D] sm:inline">{user.name.split(" ")[0]}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/rezervacije")} data-testid="menu-bookings"><CalendarCheck className="mr-2 h-4 w-4" />Moje rezervacije</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/lastnik")} data-testid="menu-owner"><LayoutDashboard className="mr-2 h-4 w-4" />Nadzorna plošča lastnika</DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/profil")} data-testid="menu-profile"><User className="mr-2 h-4 w-4" />Profil</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={async () => { await logout(); navigate("/"); }} data-testid="menu-logout"><LogOut className="mr-2 h-4 w-4" />Odjava</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AuthButtons() {
  return (
    <div className="flex items-center gap-2">
      <Link to="/prijava" className="rounded-full px-4 py-2 text-sm font-semibold text-[#14213D] transition-colors hover:bg-slate-100" data-testid="header-login-link">Prijava</Link>
      <Link to="/registracija" className="rounded-full bg-[#14213D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0E172C]" data-testid="header-register-link">Registracija</Link>
    </div>
  );
}

function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const linkCls = ({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${isActive && !window.location.hash ? "bg-slate-100 text-[#14213D]" : "text-slate-600 hover:text-[#14213D]"}`;
  return (
    <header className="sticky top-0 z-[1100] border-b border-slate-200/70 bg-white/80 backdrop-blur-xl" data-testid="site-header">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => <NavLink key={n.id} to={n.to} className={(s) => linkCls({ isActive: s.isActive && n.id !== "how" })} data-testid={`nav-${n.id}`}>{n.label}</NavLink>)}
        </nav>
        <div className="flex items-center gap-2">
          {user === null ? <div className="h-9 w-24" /> : user ? <UserMenu /> : <div className="hidden sm:block"><AuthButtons /></div>}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="rounded-full p-2 text-[#14213D] hover:bg-slate-100 lg:hidden" data-testid="mobile-menu-button" aria-label="Meni"><Menu className="h-6 w-6" /></SheetTrigger>
            <SheetContent side="right" className="z-[1200] w-72">
              <SheetTitle className="sr-only">Meni</SheetTitle>
              <div className="mt-8 flex flex-col gap-1">
                {NAV.map((n) => (
                  <Link key={n.id} to={n.to} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 font-semibold text-[#14213D] hover:bg-slate-100" data-testid={`mobile-nav-${n.id}`}>{n.label}</Link>
                ))}
                {!user && <div className="mt-4 px-2" onClick={() => setOpen(false)}><AuthButtons /></div>}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

export { Car };
