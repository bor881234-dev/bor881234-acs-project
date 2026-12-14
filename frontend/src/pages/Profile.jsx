import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { CalendarCheck, LayoutDashboard, LogOut } from "lucide-react";
import { Field, FormError, SubmitButton } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { api, errMsg, formatDate } from "@/lib/api";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) { setError("Vnesite ime in priimek."); return; }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.put("/auth/me", form);
      setUser(data);
      toast.success("Profil je posodobljen.");
    } catch (err) {
      setError(errMsg(err));
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6" data-testid="profile-page">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#14213D] font-display text-2xl font-bold text-white">{user.name[0]}</span>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#14213D]" data-testid="profile-name">{user.name}</h1>
          <p className="text-sm text-slate-500">{user.email} · član od {formatDate(user.created_at)}</p>
        </div>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link to="/rezervacije" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 font-semibold text-[#14213D] transition-shadow hover:shadow-md" data-testid="profile-bookings-link"><CalendarCheck className="h-5 w-5 text-[#22C55E]" />Moje rezervacije</Link>
        <Link to="/lastnik" className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 font-semibold text-[#14213D] transition-shadow hover:shadow-md" data-testid="profile-owner-link"><LayoutDashboard className="h-5 w-5 text-[#22C55E]" />Moja parkirna mesta</Link>
      </div>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-3xl border border-slate-200 bg-white p-6" data-testid="profile-form" noValidate>
        <h2 className="text-lg font-bold text-[#14213D]">Osebni podatki</h2>
        <Field label="Ime in priimek" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="profile-name-input" />
        <Field label="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+386 …" data-testid="profile-phone-input" />
        <Field label="E-poštni naslov" value={user.email} disabled readOnly />
        <FormError text={error} />
        <div className="max-w-[220px]"><SubmitButton loading={loading} testId="profile-save-button">Shrani</SubmitButton></div>
      </form>
      <button onClick={async () => { await logout(); navigate("/"); }} className="mt-6 flex items-center gap-2 text-sm font-semibold text-red-600 hover:underline" data-testid="profile-logout-button"><LogOut className="h-4 w-4" />Odjava</button>
    </div>
  );
}
