import { Link } from "react-router-dom";
import { Logo } from "@/components/Layout";

export const inputCls = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-[#0F172A] outline-none transition-[border-color,box-shadow] focus:border-[#22C55E] focus:ring-2 focus:ring-[#22C55E]/20";

export function Field({ label, error, ...props }) {
  return (
    <label className="block text-sm font-semibold text-[#14213D]">
      {label}
      <input className={inputCls} {...props} />
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

export function SubmitButton({ loading, children, testId }) {
  return (
    <button disabled={loading} className="w-full rounded-full bg-[#22C55E] py-3 font-display font-bold text-white shadow-md transition-[background-color,transform] hover:bg-[#16A34A] active:scale-95 disabled:opacity-70" data-testid={testId}>
      {loading ? "Trenutek…" : children}
    </button>
  );
}

export function FormError({ text }) {
  return text ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700" data-testid="auth-error">{text}</p> : null;
}

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="rise w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60">
        <div className="mb-6"><Logo /></div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#14213D]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
      </div>
    </div>
  );
}

export { Link };
