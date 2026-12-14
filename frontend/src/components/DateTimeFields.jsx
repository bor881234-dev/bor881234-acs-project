import { useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { sl } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { TIME_OPTIONS, formatDate, ljNow, toISODate } from "@/lib/api";

const fieldCls = "flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#22C55E] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/30";

export function DatePicker({ value, onChange, testId = "date-picker" }) {
  const [open, setOpen] = useState(false);
  const [y, m, d] = value.split("-").map(Number);
  const today = ljNow();
  today.setHours(0, 0, 0, 0);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={fieldCls} data-testid={testId}>
        <CalendarDays className="h-4 w-4 text-[#22C55E]" />
        {formatDate(value)}
      </PopoverTrigger>
      <PopoverContent className="z-[1300] w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={sl}
          weekStartsOn={1}
          selected={new Date(y, m - 1, d)}
          disabled={{ before: today }}
          onSelect={(date) => { if (date) { onChange(toISODate(date)); setOpen(false); } }}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}

export function TimeSelect({ value, onChange, testId, options = TIME_OPTIONS, label }) {
  return (
    <label className={`${fieldCls} relative cursor-pointer`}>
      <Clock className="h-4 w-4 shrink-0 text-[#22C55E]" />
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full cursor-pointer appearance-none bg-transparent outline-none" data-testid={testId} aria-label={label}>
        {options.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
    </label>
  );
}

export default function DateTimeFields({ value, onChange, prefix = "dt", layout = "grid grid-cols-1 gap-2 sm:grid-cols-3" }) {
  const set = (k) => (v) => {
    const next = { ...value, [k]: v };
    if (k === "start" && next.end <= v) {
      const idx = TIME_OPTIONS.indexOf(v);
      next.end = TIME_OPTIONS[Math.min(idx + 2, TIME_OPTIONS.length - 1)];
    }
    onChange(next);
  };
  return (
    <div className={layout}>
      <div>
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Datum</span>
        <DatePicker value={value.date} onChange={set("date")} testId={`${prefix}-date`} />
      </div>
      <div>
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Od</span>
        <TimeSelect value={value.start} onChange={set("start")} testId={`${prefix}-start`} options={TIME_OPTIONS.slice(0, -1)} label="Začetni čas" />
      </div>
      <div>
        <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Do</span>
        <TimeSelect value={value.end} onChange={set("end")} testId={`${prefix}-end`} options={TIME_OPTIONS.slice(1)} label="Končni čas" />
      </div>
    </div>
  );
}
