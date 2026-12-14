import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

export function Spinner({ label = "Nalagam…" }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500" data-testid="loading-state">
      <Loader2 className="h-8 w-8 animate-spin text-[#22C55E]" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action, to, testId = "empty-state" }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center" data-testid={testId}>
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#16A34A]">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="text-lg font-bold text-[#14213D]">{title}</h3>
      {text && <p className="mt-2 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && to && (
        <Link to={to} className="mt-6 rounded-full bg-[#22C55E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#16A34A]" data-testid={`${testId}-action`}>
          {action}
        </Link>
      )}
    </div>
  );
}

export function ErrorState({ text, onRetry }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-red-200 bg-red-50 p-8 text-center" data-testid="error-state">
      <p className="font-semibold text-red-700">{text}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 rounded-full bg-[#14213D] px-5 py-2 text-sm font-semibold text-white" data-testid="error-retry-button">
          Poskusi znova
        </button>
      )}
    </div>
  );
}
