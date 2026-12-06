"use client";

import { useEffect, useRef, useState } from "react";

export type MonthPoint = { key: string; label: string; revenue: number; units: number };

const fmtFull = (n: number) => `£${n.toLocaleString("en-GB")}`;
const fmtAxis = (n: number) => (n >= 1_000_000 ? `£${n / 1_000_000}M` : n >= 1000 ? `£${n / 1000}K` : `£${n}`);

/** Round the axis max up to a clean step (1, 2, 2.5, 5 × 10ⁿ). */
function niceScale(max: number, ticks = 4): number[] {
  if (max <= 0) return [0, 1000, 2000, 3000, 4000];
  const raw = max / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  return Array.from({ length: ticks + 1 }, (_, i) => i * step);
}

/**
 * Monthly sales revenue: single series, one hue (no legend; the title names it).
 * Columns capped at 24px with 4px rounded tops, hairline grid, per-bar
 * hover/focus tooltip, latest month labelled, and a table view for access.
 */
export function SalesChart({ data }: { data: MonthPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  // Draw at the container's real pixel width so text stays 11px on phones.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.round(entry!.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ticks = niceScale(Math.max(...data.map((d) => d.revenue)));
  const top = ticks[ticks.length - 1]!;

  const W = width;
  const H = 220;
  const pad = { l: 48, r: 8, t: 22, b: 26 };
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const band = plotW / data.length;
  const barW = Math.min(24, band - 2);
  const y = (v: number) => pad.t + plotH - (v / top) * plotH;
  const last = data.length - 1;
  // On narrow screens label every other month (always keeping the latest).
  const showLabel = (i: number) => band >= 30 || (last - i) % 2 === 0;

  const hovered = active !== null ? data[active] : null;
  const total = data.reduce((s, d) => s + d.revenue, 0);
  const units = data.reduce((s, d) => s + d.units, 0);

  return (
    <div>
      <div className="relative" ref={wrapRef}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full" role="img" aria-label="Monthly sales revenue, last 12 months">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeWidth={1} />
              <text x={pad.l - 8} y={y(t)} textAnchor="end" dominantBaseline="middle" className="fill-slate-500 text-[11px]">
                {fmtAxis(t)}
              </text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx = pad.l + band * i + band / 2;
            const h = Math.max(0, pad.t + plotH - y(d.revenue));
            const x = cx - barW / 2;
            const r = Math.min(4, h, barW / 2);
            const yTop = pad.t + plotH - h;
            // Rounded top corners, square at the baseline.
            const path =
              h > 0
                ? `M${x},${pad.t + plotH} V${yTop + r} Q${x},${yTop} ${x + r},${yTop} H${x + barW - r} Q${x + barW},${yTop} ${x + barW},${yTop + r} V${pad.t + plotH} Z`
                : "";
            return (
              <g key={d.key}>
                {path && (
                  <path d={path} className={active === i ? "fill-brand-500" : "fill-brand-600"} style={{ transition: "fill 120ms" }} />
                )}
                {showLabel(i) && (
                  <text x={cx} y={H - 8} textAnchor="middle" className="fill-slate-500 text-[11px]">
                    {d.label}
                  </text>
                )}
                {i === last && d.revenue > 0 && (
                  <text x={cx} y={yTop - 6} textAnchor="middle" className="fill-slate-900 text-[11px] font-semibold">
                    {fmtAxis(Math.round(d.revenue / 100) * 100)}
                  </text>
                )}
                {/* Hit target: the whole column band, bigger than the bar */}
                <rect
                  x={pad.l + band * i}
                  y={pad.t}
                  width={band}
                  height={plotH}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`${d.label}: ${fmtFull(d.revenue)} from ${d.units} sale${d.units === 1 ? "" : "s"}`}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="cursor-default outline-none"
                />
              </g>
            );
          })}
        </svg>

        {hovered && active !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
            style={{ left: `${((pad.l + band * active + band / 2) / W) * 100}%` }}
          >
            <p className="text-sm font-semibold text-slate-900">{fmtFull(hovered.revenue)}</p>
            <p className="text-slate-500">
              {hovered.label} · {hovered.units} sale{hovered.units === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>

      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-700">View as table</summary>
        <table className="table mt-2">
          <thead>
            <tr>
              <th>Month</th>
              <th className="text-right">Sales</th>
              <th className="text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key}>
                <td>{d.label}</td>
                <td className="text-right">{d.units}</td>
                <td className="text-right">{fmtFull(d.revenue)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td>Total</td>
              <td className="text-right">{units}</td>
              <td className="text-right">{fmtFull(total)}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}
