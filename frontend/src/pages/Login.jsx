import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AuthShell, { Field, FormError, SubmitButton } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/rezervacije";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) { setError("Vnesite e-poštni naslov in geslo."); return; }
    setLoading(true);
    setError("");
    try {
      const u = await login(email, password);
      toast.success(`Pozdravljeni, ${u.name.split(" ")[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Prijava" subtitle="Dobrodošli nazaj na Parkly." footer={<>Še nimate računa? <Link to="/registracija" state={location.state} className="font-semibold text-[#16A34A]" data-testid="login-to-register">Registrirajte se</Link></>}>
      <form onSubmit={submit} className="space-y-4" data-testid="login-form" noValidate>
        <Field label="E-poštni naslov" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email-input" />
        <Field label="Geslo" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="login-password-input" />
        <div className="text-right"><Link to="/pozabljeno-geslo" className="text-sm font-semibold text-slate-500 hover:text-[#14213D]" data-testid="login-forgot-link">Pozabljeno geslo?</Link></div>
        <FormError text={error} />
        <SubmitButton loading={loading} testId="login-submit-button">Prijava</SubmitButton>
      </form>
      <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-xs text-slate-600" data-testid="demo-accounts">
        <p className="font-bold text-[#14213D]">Demo računa</p>
        <p className="mt-1">Voznik: voznik@parkly.si / Voznik123!</p>
        <p>Lastnik: lastnik@parkly.si / Lastnik123!</p>
      </div>
    </AuthShell>
  );
}
