import type { Bucket } from "@/lib/reports";

const TONE_COLOR: Record<NonNullable<Bucket["tone"]>, string> = {
  good: "var(--chart-good)",
  warning: "var(--chart-warning)",
  critical: "var(--chart-critical)",
  neutral: "var(--chart-neutral)",
};

const pct = (v: number, total: number) => (total ? Math.round((v / total) * 100) : 0);

/** Mốc trục y "đẹp": 0, bước, 2*bước… vượt giá trị lớn nhất. */
function niceTicks(max: number) {
  if (max <= 0) return [0, 1];
  const rough = max / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? mag * 10;
  const ticks = [];
  for (let v = 0; v < max + step; v += Math.max(1, step)) ticks.push(v);
  return ticks;
}

/** Biểu đồ cột theo thời gian (một chuỗi). Rê chuột vào cột để xem số. */
export function ColumnChart({ data, label }: { data: Bucket[]; label: string }) {
  const W = 960;
  const H = 220;
  const pad = { l: 36, r: 8, t: 12, b: 28 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const max = Math.max(0, ...data.map((d) => d.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.max(2, Math.min(28, slot - 2));
  const labelEvery = Math.ceil(data.length / 12);
  const y = (v: number) => pad.t + plotH - (v / top) * plotH;
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}: tổng ${total} lượt`}
        className="h-auto w-full text-muted-foreground"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--chart-axis)" : "var(--chart-grid)"} strokeWidth={1} />
            <text x={pad.l - 6} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="currentColor" className="tabular-nums">
              {t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + slot * i + slot / 2;
          const h = (d.value / top) * plotH;
          const r = Math.min(4, barW / 2, h);
          const x0 = cx - barW / 2;
          const yb = pad.t + plotH;
          return (
            <g key={d.key} className="group">
              <title>{`${d.label}: ${d.value} lượt`}</title>
              <rect x={pad.l + slot * i} y={pad.t} width={slot} height={plotH} fill="transparent" className="group-hover:fill-[var(--chart-grid)]/60" />
              {d.value > 0 && (
                <path
                  d={`M${x0},${yb} V${yb - h + r} Q${x0},${yb - h} ${x0 + r},${yb - h} H${x0 + barW - r} Q${x0 + barW},${yb - h} ${x0 + barW},${yb - h + r} V${yb} Z`}
                  fill="var(--chart-1)"
                />
              )}
              {i % labelEvery === 0 && (
                <text x={cx} y={H - 10} textAnchor="middle" fontSize={11} fill="currentColor">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}

/** Thanh ngang có nhãn, số và %: dùng cho phân loại (loại hiến, nhóm máu, kết quả…). */
export function BarList({ data, emptyText = "Không có dữ liệu" }: { data: Bucket[]; emptyText?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const max = Math.max(1, ...data.map((d) => d.value));
  if (!data.length) return <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>;
  return (
    <ul className="grid gap-2.5">
      {data.map((d) => (
        <li key={d.key} className="grid grid-cols-[minmax(6rem,11rem)_1fr_auto] items-center gap-3 text-sm" title={`${d.label}: ${d.value} lượt (${pct(d.value, total)}%)`}>
          <span className="flex items-center gap-2 truncate">
            {d.tone && <span className="size-2.5 shrink-0 rounded-full" style={{ background: TONE_COLOR[d.tone] }} aria-hidden />}
            {d.label}
          </span>
          <span className="h-3 rounded-r bg-muted" aria-hidden>
            {d.value > 0 && (
              <span
                className="block h-full rounded-r"
                style={{
                  width: `${Math.max(2, (d.value / max) * 100)}%`,
                  background: d.tone ? TONE_COLOR[d.tone] : "var(--chart-1)",
                }}
              />
            )}
          </span>
          <span className="w-20 text-right tabular-nums">
            <span className="font-semibold">{d.value}</span>{" "}
            <span className="text-muted-foreground">({pct(d.value, total)}%)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
