import { useState } from "react";
import { Link } from "react-router-dom";
import AuthShell, { Field, FormError, SubmitButton } from "@/components/AuthShell";
import { api, errMsg } from "@/lib/api";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError("Vnesite e-poštni naslov."); return; }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setResult(data);
    } catch (err) {
      setError(errMsg(err));
    }
    setLoading(false);
  };

  return (
    <AuthShell title="Pozabljeno geslo" subtitle="Pripravili bomo povezavo za ponastavitev gesla." footer={<Link to="/prijava" className="font-semibold text-[#16A34A]" data-testid="forgot-back-login">Nazaj na prijavo</Link>}>
      {result ? (
        <div className="space-y-4" data-testid="forgot-result">
          <p className="rounded-xl bg-[#DCFCE7] p-3 text-sm font-medium text-[#15803D]">{result.message}</p>
          {result.reset_token && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <p className="font-semibold">Simulirano e-sporočilo</p>
              <p className="mt-1">V pravi aplikaciji bi povezavo prejeli po e-pošti.</p>
              <Link to={`/ponastavi-geslo?token=${result.reset_token}`} className="mt-2 inline-block font-bold text-[#14213D] underline" data-testid="forgot-reset-link">Ponastavi geslo</Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="E-poštni naslov" type="email" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="forgot-email-input" />
          <FormError text={error} />
          <SubmitButton loading={loading} testId="forgot-submit-button">Pošlji povezavo</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
