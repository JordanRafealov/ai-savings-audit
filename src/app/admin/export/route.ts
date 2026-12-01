import { isAdmin } from "@/lib/auth";
import { listLeads } from "@/lib/leads";

export const dynamic = "force-dynamic";

function csvCell(value: string | number): string {
  let s = String(value);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  if (!(await isAdmin())) {
    return new Response("Unauthorized", { status: 401 });
  }
  const leads = await listLeads();
  const header = [
    "created_at",
    "first_name",
    "email",
    "business_type",
    "team_size",
    "admin_hours_per_person",
    "hourly_cost",
    "leads_per_month",
    "hours_saved_per_week",
    "dollars_saved_per_year",
    "is_demo",
  ];
  const lines = [header.join(",")];
  for (const l of leads) {
    lines.push(
      [
        l.createdAt,
        l.firstName,
        l.email,
        l.businessType,
        l.teamSize,
        l.adminHours,
        l.hourlyCost,
        l.leadsPerMonth,
        l.hoursSavedPerWeek.toFixed(2),
        Math.round(l.dollarsSavedPerYear),
        String(l.isDemo),
      ]
        .map(csvCell)
        .join(","),
    );
  }
  const date = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ai-savings-leads-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
