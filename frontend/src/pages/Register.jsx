import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import AuthShell, { Field, FormError, SubmitButton } from "@/components/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/iskanje";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Vnesite ime in priimek.";
    if (!EMAIL_RE.test(form.email.trim())) errs.email = "Vnesite veljaven e-poštni naslov.";
    if (form.password.length < 8) errs.password = "Geslo mora imeti vsaj 8 znakov.";
    if (form.confirm !== form.password) errs.confirm = "Gesli se ne ujemata.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    setError("");
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      toast.success("Račun je ustvarjen. Dobrodošli na Parkly!");
      navigate(from, { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Ustvari račun" subtitle="En račun za rezervacije in oddajo lastnih mest." footer={<>Že imate račun? <Link to="/prijava" state={location.state} className="font-semibold text-[#16A34A]" data-testid="register-to-login">Prijavite se</Link></>}>
      <form onSubmit={submit} className="space-y-4" data-testid="register-form" noValidate>
        <Field label="Ime in priimek" value={form.name} onChange={set("name")} error={errors.name} autoComplete="name" data-testid="register-name-input" />
        <Field label="E-poštni naslov" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" data-testid="register-email-input" />
        <Field label="Geslo" type="password" value={form.password} onChange={set("password")} error={errors.password} autoComplete="new-password" data-testid="register-password-input" />
        <Field label="Ponovi geslo" type="password" value={form.confirm} onChange={set("confirm")} error={errors.confirm} autoComplete="new-password" data-testid="register-confirm-input" />
        <FormError text={error} />
        <SubmitButton loading={loading} testId="register-submit-button">Ustvari račun</SubmitButton>
      </form>
    </AuthShell>
  );
}
