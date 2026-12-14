import { Switch } from "@/components/ui/switch";
import { TimeSelect } from "@/components/DateTimeFields";
import { TIME_OPTIONS, WEEKDAYS } from "@/lib/api";

const preset = (start, end, days) => Array.from({ length: 7 }, (_, i) => ({ weekday: i, enabled: days.includes(i), start, end }));
export const PRESETS = [
  ["Vsak dan 24/7", preset("00:00", "24:00", [0, 1, 2, 3, 4, 5, 6])],
  ["Delavniki 7–19", preset("07:00", "19:00", [0, 1, 2, 3, 4])],
  ["Vikendi", preset("08:00", "22:00", [5, 6])],
];
export const DEFAULT_SCHEDULE = preset("07:00", "22:00", [0, 1, 2, 3, 4, 5, 6]);

export default function AvailabilityEditor({ value, onChange }) {
  const set = (i, patch) => onChange(value.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  return (
    <div data-testid="availability-editor">
      <div className="mb-3 flex flex-wrap gap-2">
        {PRESETS.map(([label, days], i) => (
          <button key={label} type="button" onClick={() => onChange(days)} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#22C55E]" data-testid={`availability-preset-${i}`}>{label}</button>
        ))}
      </div>
      <div className="space-y-2">
        {value.map((d, i) => (
          <div key={d.weekday} className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-2xl bg-slate-50 px-4 py-2.5 sm:grid-cols-[150px_1fr_1fr]">
            <label className="flex items-center gap-3 text-sm font-semibold text-[#14213D]">
              <Switch checked={d.enabled} onCheckedChange={(v) => set(i, { enabled: v })} data-testid={`availability-toggle-${i}`} />
              {WEEKDAYS[d.weekday]}
            </label>
            {d.enabled ? (
              <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-2">
                <TimeSelect value={d.start} onChange={(v) => set(i, { start: v })} options={TIME_OPTIONS.slice(0, -1)} testId={`availability-start-${i}`} label="Od" />
                <TimeSelect value={d.end} onChange={(v) => set(i, { end: v })} options={TIME_OPTIONS.slice(1)} testId={`availability-end-${i}`} label="Do" />
                {d.start >= d.end && <span className="col-span-2 text-xs text-red-600">Začetni čas mora biti pred končnim.</span>}
              </div>
            ) : <span className="text-right text-sm text-slate-400 sm:col-span-2 sm:text-left">Ni na voljo</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
