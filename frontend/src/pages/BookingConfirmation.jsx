import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Navigation } from "lucide-react";
import { ErrorState, Spinner } from "@/components/States";
import { PAYMENT_LABELS, PAYMENT_STATUS, api, directionsUrl, errMsg, formatDateLong, formatEUR, formatHours, imgUrl } from "@/lib/api";

const Line = ({ label, value, testId, strong }) => (
  <div className="flex justify-between gap-4 py-2.5 text-sm">
    <span className="text-slate-500">{label}</span>
    <span className={`text-right ${strong ? "font-display text-base font-extrabold text-[#14213D]" : "font-semibold text-[#0F172A]"}`} data-testid={testId}>{value}</span>
  </div>
);

export default function BookingConfirmation() {
  const { id } = useParams();
  const [b, setB] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/bookings/${id}`).then((r) => setB(r.data)).catch((e) => setError(errMsg(e))); }, [id]);
  if (error) return <div className="px-4 py-20"><ErrorState text={error} /></div>;
  if (!b) return <Spinner />;
  return (
    <div className="mx-auto max-w-2xl px-4 py-12" data-testid="booking-confirmation-page">
      <div className="rise text-center">
        <svg viewBox="0 0 52 52" className="mx-auto h-20 w-20">
          <circle cx="26" cy="26" r="25" fill="#22C55E" />
          <path className="check-draw" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" d="M14 27l8 8 16-17" />
        </svg>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-[#14213D] sm:text-4xl" data-testid="confirmation-title">Rezervacija potrjena!</h1>
        <p className="mt-2 text-slate-500">Potrdilo o plačilu smo shranili v tvoj račun. Številka rezervacije: <b className="text-[#14213D]" data-testid="confirmation-booking-id">{b.id.slice(-8).toUpperCase()}</b></p>
      </div>
      <div className="rise mt-10 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" style={{ animationDelay: "120ms" }}>
        {b.listing_photo && <img src={imgUrl(b.listing_photo)} alt="" className="h-44 w-full object-cover" />}
        <div className="p-6">
          <h2 className="font-display text-xl font-bold text-[#14213D]" data-testid="confirmation-listing-name">{b.listing_name}</h2>
          <p className="text-sm text-slate-500">{b.listing_address}</p>
          <div className="mt-4 divide-y divide-slate-100">
            <Line label="Datum" value={formatDateLong(b.date)} testId="confirmation-date" />
            <Line label="Čas" value={`${b.start_time}–${b.end_time} (${formatHours(b.hours)})`} testId="confirmation-time" />
            <Line label="Vozilo" value={b.vehicle_plate} />
            <Line label="Urna postavka" value={`${formatEUR(b.price_per_hour)} / uro`} />
            <Line label="Storitvena provizija" value={formatEUR(b.service_fee)} />
            <Line label="Način plačila" value={PAYMENT_LABELS[b.payment.method]} />
            <Line label="Status plačila" value={PAYMENT_STATUS[b.payment.status]} testId="confirmation-payment-status" />
            <Line label="ID transakcije" value={b.payment.transaction_id} />
            <Line label="Skupaj plačano" value={formatEUR(b.total)} testId="confirmation-total" strong />
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a href={directionsUrl(b.lat, b.lng)} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#22C55E] py-3 font-semibold text-white hover:bg-[#16A34A]" data-testid="confirmation-directions"><Navigation className="h-4 w-4" />Navodila za pot</a>
        <Link to="/rezervacije" className="flex flex-1 items-center justify-center rounded-full bg-[#14213D] py-3 font-semibold text-white hover:bg-[#0E172C]" data-testid="confirmation-my-bookings">Moje rezervacije</Link>
      </div>
    </div>
  );
}
