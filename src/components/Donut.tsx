"use client";

import { useState } from "react";
import type { Category, Slice } from "@/lib/calc";
import { formatHours, formatUsd, formatUsdShort } from "./format";

export const SLICE_COLORS: Record<Category, string> = {
  "Email and follow-ups": "#4F46E5",
  Scheduling: "#6366F1",
  "Lead response": "#059669",
  Reporting: "#0EA5E9",
  Content: "#94A3B8",
};

const R = 78;
const C = 2 * Math.PI * R;
const GAP = 3;

export default function Donut({ slices, totalHours }: { slices: Slice[]; totalHours: number }) {
  const [active, setActive] = useState<Category | null>(null);
  const total = slices.reduce((s, x) => s + x.hoursPerWeek, 0) || 1;
  const visible = slices.filter((s) => s.hoursPerWeek > 0.001);
  const gap = visible.length > 1 ? GAP : 0;

  const arcs = slices.map((s, i) => {
    const share = s.hoursPerWeek / total;
    const offset = (slices.slice(0, i).reduce((sum, x) => sum + x.hoursPerWeek, 0) / total) * C;
    return { ...s, share, len: Math.max(0, share * C - gap), offset };
  });

  const current = active ? slices.find((s) => s.category === active) : null;

  return (
    <div className="donut-wrap">
      <div className="donut" onMouseLeave={() => setActive(null)}>
        <svg viewBox="0 0 200 200" role="img" aria-label="Savings split by category">
          <circle cx="100" cy="100" r={R} className="donut-track" />
          <g transform="rotate(-90 100 100)">
            {arcs.map((a) => (
              <circle
                key={a.category}
                cx="100"
                cy="100"
                r={R}
                className={`donut-slice${active && active !== a.category ? " is-dim" : ""}${active === a.category ? " is-active" : ""}`}
                style={{
                  stroke: SLICE_COLORS[a.category],
                  strokeDasharray: `${a.len} ${C}`,
                  strokeDashoffset: -a.offset,
                }}
                tabIndex={a.len > 0 ? 0 : -1}
                role="button"
                aria-label={`${a.category}: ${formatHours(a.hoursPerWeek)} hours a week, ${formatUsd(a.dollarsPerYear)} a year (estimate)`}
                onMouseEnter={() => setActive(a.category)}
                onFocus={() => setActive(a.category)}
                onBlur={() => setActive(null)}
                onClick={() => setActive((p) => (p === a.category ? null : a.category))}
              />
            ))}
          </g>
        </svg>
        <div className="donut-center" aria-live="polite">
          {current ? (
            <>
              <span className="donut-center-label">{current.category}</span>
              <strong className="donut-center-num">{formatHours(current.hoursPerWeek)}h</strong>
              <span className="donut-center-sub">
                {formatUsdShort(current.dollarsPerYear)}/yr · est.
              </span>
            </>
          ) : (
            <>
              <span className="donut-center-label">Saved weekly</span>
              <strong className="donut-center-num">{formatHours(totalHours)}h</strong>
              <span className="donut-center-sub">tap a slice</span>
            </>
          )}
        </div>
      </div>
      <ul className="legend">
        {arcs.map((a) => (
          <li key={a.category}>
            <button
              type="button"
              className={`legend-item${active === a.category ? " is-active" : ""}`}
              onMouseEnter={() => setActive(a.category)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(a.category)}
              onBlur={() => setActive(null)}
              onClick={() => setActive((p) => (p === a.category ? null : a.category))}
            >
              <span className="legend-dot" style={{ background: SLICE_COLORS[a.category] }} />
              <span className="legend-name">{a.category}</span>
              <span className="legend-val">
                {formatHours(a.hoursPerWeek)}h · {Math.round(a.share * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
