import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import AuthShell, { Field, FormError, SubmitButton } from "@/components/AuthShell";
import { api, errMsg } from "@/lib/api";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) { setError("Geslo mora imeti vsaj 8 znakov."); return; }
    if (password !== confirm) { setError("Gesli se ne ujemata."); return; }
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Geslo je spremenjeno. Zdaj se lahko prijavite.");
      navigate("/prijava");
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Novo geslo" subtitle="Izberite novo geslo za svoj račun." footer={<Link to="/prijava" className="font-semibold text-[#16A34A]">Nazaj na prijavo</Link>}>
      {!token ? <FormError text="Povezava za ponastavitev ni veljavna." /> : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Novo geslo" type="password" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="reset-password-input" />
          <Field label="Ponovi geslo" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} data-testid="reset-confirm-input" />
          <FormError text={error} />
          <SubmitButton loading={loading} testId="reset-submit-button">Shrani novo geslo</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
