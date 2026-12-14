import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center" data-testid="not-found-page">
      <p className="font-display text-7xl font-extrabold text-[#22C55E]">404</p>
      <h1 className="mt-4 text-2xl font-bold text-[#14213D]">Ta stran je zapeljala drugam</h1>
      <p className="mt-2 text-slate-500">Strani, ki jo iščete, ni mogoče najti.</p>
      <Link to="/" className="mt-6 rounded-full bg-[#14213D] px-6 py-3 font-semibold text-white" data-testid="not-found-home">Na domačo stran</Link>
    </div>
  );
}
