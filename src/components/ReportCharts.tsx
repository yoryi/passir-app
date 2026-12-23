type Slice = { label: string; value: number; color: string };

export function DonutChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: Slice[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = slices.reduce((sum, item) => sum + item.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0" aria-hidden>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#eef2f7" strokeWidth="16" />
        {total > 0 &&
          slices.map((slice) => {
            const length = (slice.value / total) * circumference;
            const circle = (
              <circle
                key={slice.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="16"
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                transform="rotate(-90 70 70)"
              />
            );
            offset += length;
            return circle;
          })}
        <text x="70" y="66" textAnchor="middle" className="fill-slate-900 text-[22px] font-semibold">
          {centerValue}
        </text>
        <text x="70" y="84" textAnchor="middle" className="fill-slate-400 text-[10px]">
          {centerLabel}
        </text>
      </svg>
      <div className="min-w-0 flex-1 space-y-2">
        {slices.map((slice) => (
          <div key={slice.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: slice.color }} />
              <span className="truncate">{slice.label}</span>
            </span>
            <span className="font-medium text-slate-900">{slice.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BarList({
  items,
  color = "#0075dc",
}: {
  items: { label: string; value: number; hint?: string; max?: number }[];
  color?: string;
}) {
  const fallbackMax = Math.max(...items.map((item) => item.value), 1);

  if (items.length === 0) {
    return <p className="text-sm text-slate-500">Sin registros</p>;
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const max = item.max && item.max > 0 ? item.max : fallbackMax;
        return (
          <div key={item.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate text-slate-700">{item.label}</span>
              <span className="shrink-0 font-medium text-slate-900">
                {item.value}
                {item.hint ? <span className="ml-1 font-normal text-slate-400">{item.hint}</span> : null}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-[width] duration-500"
                style={{ width: `${Math.min((item.value / max) * 100, 100)}%`, background: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StackedBar({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
      {total > 0 &&
        segments
          .filter((item) => item.value > 0)
          .map((item) => (
            <div
              key={item.label}
              title={`${item.label}: ${item.value}`}
              className="h-full"
              style={{ width: `${(item.value / total) * 100}%`, background: item.color }}
            />
          ))}
    </div>
  );
}

export function CoverageMeter({ value }: { value: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const length = (Math.min(Math.max(value, 0), 100) / 100) * circumference;

  return (
    <svg viewBox="0 0 110 110" className="h-28 w-28" aria-hidden>
      <circle cx="55" cy="55" r={radius} fill="none" stroke="#d7ebfa" strokeWidth="10" />
      <circle
        cx="55"
        cy="55"
        r={radius}
        fill="none"
        stroke="#0075dc"
        strokeWidth="10"
        strokeDasharray={`${length} ${circumference - length}`}
        strokeLinecap="round"
        transform="rotate(-90 55 55)"
      />
      <text x="55" y="52" textAnchor="middle" className="fill-slate-900 text-[20px] font-semibold">
        {value}%
      </text>
      <text x="55" y="68" textAnchor="middle" className="fill-slate-400 text-[9px]">
        cobertura
      </text>
    </svg>
  );
}
