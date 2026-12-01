"use client";

import { formatHours } from "./format";

export default function Bars({ now, after }: { now: number; after: number }) {
  const max = Math.max(now, 1);
  const cut = now > 0 ? Math.round((1 - after / now) * 100) : 0;
  return (
    <div className="bars">
      <div className="bars-head">
        <span className="mono-label">TEAM HOURS ON ADMIN · PER WEEK</span>
        <span className="pill pill-soft">−{cut}% est.</span>
      </div>
      <div className="bar-row">
        <span className="bar-name">Now</span>
        <div className="bar-track">
          <div className="bar-fill bar-now" style={{ "--s": now / max } as React.CSSProperties} />
        </div>
        <span className="bar-val">{formatHours(now)}h</span>
      </div>
      <div className="bar-row">
        <span className="bar-name">With AI</span>
        <div className="bar-track">
          <div className="bar-fill bar-after" style={{ "--s": after / max } as React.CSSProperties} />
        </div>
        <span className="bar-val">{formatHours(after)}h</span>
      </div>
    </div>
  );
}
