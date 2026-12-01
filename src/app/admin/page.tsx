import type { Metadata } from "next";
import Link from "next/link";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { listLeads, storageLabel, type Lead } from "@/lib/leads";
import { logout } from "./actions";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Leads · AI Savings Audit",
  robots: { index: false, follow: false },
};

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const when = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

const DAY = 86_400_000;
const dayLabel = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });

/** Leads per UTC day for the last 7 days, oldest first. */
function last7Days(leads: Lead[], now = Date.now()) {
  const today = Math.floor(now / DAY);
  const days = Array.from({ length: 7 }, (_, i) => ({ day: today - 6 + i, count: 0 }));
  for (const l of leads) {
    const d = Math.floor(new Date(l.createdAt).getTime() / DAY);
    const slot = days.find((x) => x.day === d);
    if (slot) slot.count += 1;
  }
  return days.map((d) => ({ ...d, label: dayLabel.format(new Date(d.day * DAY)) }));
}

function Sparkline({ points }: { points: { count: number; label: string }[] }) {
  const w = 160;
  const h = 44;
  const max = Math.max(1, ...points.map((p) => p.count));
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - 4 - (p.count / max) * (h - 10)] as const);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = xy[xy.length - 1];
  return (
    <svg
      className="sparkline"
      viewBox={`-4 0 ${w + 8} ${h}`}
      role="img"
      aria-label={`Leads per day, last 7 days: ${points.map((p) => `${p.label} ${p.count}`).join(", ")}`}
    >
      <defs>
        <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${line} ${w},${h}`} fill="url(#spark-fill)" />
      <polyline points={line} fill="none" stroke="#4f46e5" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r="3.5" fill="#059669" />
    </svg>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  if (!(await isAdmin())) {
    return (
      <main className="admin-shell admin-center">
        <div className="card login-card">
          <p className="mono-label">ADMIN · LOCKED</p>
          <h1 className="admin-title">Leads dashboard</h1>
          {adminConfigured() ? (
            <>
              <p className="muted">Only the owner can see saved leads. Enter the admin password to continue.</p>
              <LoginForm />
            </>
          ) : (
            <p className="muted">
              Admin access is disabled until an <code>ADMIN_PASSWORD</code> secret is set for this app.
            </p>
          )}
          <Link href="/" className="back-link">
            ← Back to the audit
          </Link>
        </div>
      </main>
    );
  }

  const hideDemo = (await searchParams).demo === "hide";
  const allLeads = await listLeads();
  const demoCount = allLeads.filter((l) => l.isDemo).length;
  const leads = hideDemo ? allLeads.filter((l) => !l.isDemo) : allLeads;
  const avgSavings = leads.length ? leads.reduce((sum, l) => sum + l.dollarsSavedPerYear, 0) / leads.length : 0;
  const typeCounts = new Map<string, number>();
  for (const l of leads) typeCounts.set(l.businessType, (typeCounts.get(l.businessType) ?? 0) + 1);
  const topType = [...typeCounts].sort((a, b) => b[1] - a[1])[0];
  const week = last7Days(leads);
  const weekTotal = week.reduce((sum, d) => sum + d.count, 0);

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="mono-label">ADMIN · {storageLabel.toUpperCase()}</p>
          <h1 className="admin-title">Leads</h1>
        </div>
        <div className="admin-actions">
          {demoCount > 0 && (
            <Link
              href={hideDemo ? "/admin" : "/admin?demo=hide"}
              className={`demo-toggle${hideDemo ? "" : " is-on"}`}
              role="switch"
              aria-checked={!hideDemo}
            >
              <span className="demo-toggle-track" aria-hidden="true">
                <span className="demo-toggle-knob" />
              </span>
              Demo leads ({demoCount})
            </Link>
          )}
          <a href="/admin/export" className="btn btn-primary" download>
            Export CSV
          </a>
          <form action={logout}>
            <button type="submit" className="btn btn-ghost">
              Log out
            </button>
          </form>
        </div>
      </header>

      <section className="admin-stats" aria-label="Key numbers">
        <div className="card stat">
          <span className="mono-label">TOTAL LEADS</span>
          <strong className="stat-num">{leads.length}</strong>
          <span className="stat-sub">{hideDemo ? "demo leads hidden" : `incl. ${demoCount} demo`}</span>
        </div>
        <div className="card stat">
          <span className="mono-label">AVG $ SAVED / YR · EST.</span>
          <strong className="stat-num accent-orange">{usd.format(avgSavings)}</strong>
          <span className="stat-sub">per lead</span>
        </div>
        <div className="card stat">
          <span className="mono-label">TOP BUSINESS TYPE</span>
          <strong className="stat-num stat-text">{topType ? topType[0] : "—"}</strong>
          <span className="stat-sub">{topType ? `${topType[1]} of ${leads.length} leads` : "no leads yet"}</span>
        </div>
        <div className="card stat stat-spark">
          <span className="mono-label">LAST 7 DAYS</span>
          <div className="spark-row">
            <strong className="stat-num">{weekTotal}</strong>
            <Sparkline points={week} />
          </div>
          <span className="stat-sub">
            {week[0].label} → {week[6].label} (UTC)
          </span>
        </div>
      </section>

      <div className="card table-card">
        {leads.length === 0 ? (
          <div className="empty-state" role="status">
            <p className="empty-state-title">No submissions yet</p>
            <p className="empty-state-copy">
              When someone saves an audit, their lead will show up here with savings estimates.
            </p>
            <Link href="/" className="btn btn-ghost">
              Open the audit
            </Link>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="leads-table">
              <thead>
                <tr>
                  <th>Received</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Business</th>
                  <th className="num">Team</th>
                  <th className="num">Admin h</th>
                  <th className="num">$/hr</th>
                  <th className="num">Leads/mo</th>
                  <th className="num">Saved h/wk</th>
                  <th className="num">Saved/yr est.</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td className="mono nowrap">{when.format(new Date(l.createdAt))}</td>
                    <td className="strong">
                      {l.firstName}
                      {l.isDemo && <span className="demo-badge">DEMO</span>}
                    </td>
                    <td className="mono">{l.email}</td>
                    <td className="nowrap">{l.businessType}</td>
                    <td className="num mono">{l.teamSize}</td>
                    <td className="num mono">{l.adminHours}</td>
                    <td className="num mono">${l.hourlyCost}</td>
                    <td className="num mono">{l.leadsPerMonth}</td>
                    <td className="num mono">{l.hoursSavedPerWeek.toFixed(1)}</td>
                    <td className="num mono accent">{usd.format(l.dollarsSavedPerYear)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
