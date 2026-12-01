import type { Metadata } from "next";
import Link from "next/link";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { listLeads, storageLabel } from "@/lib/leads";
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

export default async function AdminPage() {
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

  const leads = await listLeads();
  const totalSavings = leads.reduce((sum, l) => sum + l.dollarsSavedPerYear, 0);

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="mono-label">ADMIN · {storageLabel.toUpperCase()}</p>
          <h1 className="admin-title">Leads</h1>
        </div>
        <div className="admin-actions">
          <a href="/admin/export" className="btn btn-purple" download>
            Export CSV
          </a>
          <form action={logout}>
            <button type="submit" className="btn btn-ghost">
              Log out
            </button>
          </form>
        </div>
      </header>

      <section className="admin-stats">
        <div className="card stat">
          <span className="mono-label">TOTAL LEADS</span>
          <strong className="stat-num">{leads.length}</strong>
        </div>
        <div className="card stat">
          <span className="mono-label">SAVINGS IDENTIFIED · EST.</span>
          <strong className="stat-num">{usd.format(totalSavings)}</strong>
        </div>
      </section>

      <div className="card table-card">
        {leads.length === 0 ? (
          <p className="muted empty">No leads yet. Submissions from the audit will appear here.</p>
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
                  <th className="num">Admin h/wk</th>
                  <th className="num">$/hr</th>
                  <th className="num">Leads/mo</th>
                  <th className="num">Hours saved/wk</th>
                  <th className="num">Saved/yr (est.)</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => (
                  <tr key={l.id}>
                    <td className="mono nowrap">{when.format(new Date(l.createdAt))}</td>
                    <td className="strong">{l.firstName}</td>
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
