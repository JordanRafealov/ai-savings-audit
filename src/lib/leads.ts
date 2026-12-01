import "server-only";
import { randomUUID } from "node:crypto";
import { get, list, put } from "@vercel/blob";
import { hasPostgres, sql } from "@/lib/db";
import type { Inputs } from "@/lib/calc";

export type Lead = {
  id: string;
  firstName: string;
  email: string;
  businessType: string;
  teamSize: number;
  adminHours: number;
  hourlyCost: number;
  leadsPerMonth: number;
  hoursSavedPerWeek: number;
  dollarsSavedPerYear: number;
  createdAt: string;
};

export type NewLead = Inputs & {
  firstName: string;
  email: string;
  hoursSavedPerWeek: number;
  dollarsSavedPerYear: number;
};

// Postgres when DATABASE_URL is set (Cursor apps database), otherwise a private
// Vercel Blob store when one is connected, otherwise in-memory PGlite for local dev.
const useBlob = !hasPostgres && Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const BLOB_PREFIX = "leads/";

export const storageLabel = hasPostgres
  ? "Postgres · table leads"
  : useBlob
    ? "Vercel Blob (private) · leads/"
    : "Local PGlite · table leads";

export async function insertLead(lead: NewLead): Promise<void> {
  if (useBlob) {
    const createdAt = new Date().toISOString();
    // Inverted timestamp keeps the newest leads first in lexical listings.
    const sortKey = String(9_999_999_999_999 - Date.now()).padStart(13, "0");
    const id = randomUUID();
    const record: Lead = { id, createdAt, ...lead };
    await put(`${BLOB_PREFIX}${sortKey}-${id}.json`, JSON.stringify(record), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    return;
  }
  await sql(
    `insert into leads (first_name, email, business_type, team_size, admin_hours, hourly_cost,
       leads_per_month, hours_saved_per_week, dollars_saved_per_year)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      lead.firstName,
      lead.email,
      lead.businessType,
      lead.teamSize,
      lead.adminHours,
      lead.hourlyCost,
      lead.leadsPerMonth,
      lead.hoursSavedPerWeek.toFixed(2),
      lead.dollarsSavedPerYear.toFixed(2),
    ],
  );
}

type LeadRow = {
  id: string | number;
  first_name: string;
  email: string;
  business_type: string;
  team_size: number;
  admin_hours: number;
  hourly_cost: number;
  leads_per_month: number;
  hours_saved_per_week: string | number;
  dollars_saved_per_year: string | number;
  created_at: Date | string;
};

export async function listLeads(): Promise<Lead[]> {
  if (useBlob) return listBlobLeads();
  const rows = await sql<LeadRow>(
    `select id, first_name, email, business_type, team_size, admin_hours, hourly_cost,
            leads_per_month, hours_saved_per_week, dollars_saved_per_year, created_at
     from leads order by created_at desc, id desc limit 5000`,
  );
  return rows.map((r) => ({
    id: String(r.id),
    firstName: r.first_name,
    email: r.email,
    businessType: r.business_type,
    teamSize: Number(r.team_size),
    adminHours: Number(r.admin_hours),
    hourlyCost: Number(r.hourly_cost),
    leadsPerMonth: Number(r.leads_per_month),
    hoursSavedPerWeek: Number(r.hours_saved_per_week),
    dollarsSavedPerYear: Number(r.dollars_saved_per_year),
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

async function listBlobLeads(): Promise<Lead[]> {
  const pathnames: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: BLOB_PREFIX, cursor, limit: 1000 });
    pathnames.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const leads: Lead[] = [];
  const batchSize = 20;
  for (let i = 0; i < pathnames.length; i += batchSize) {
    const batch = await Promise.all(
      pathnames.slice(i, i + batchSize).map(async (pathname) => {
        const result = await get(pathname, { access: "private", useCache: false });
        if (!result?.stream) return null;
        try {
          return JSON.parse(await new Response(result.stream).text()) as Lead;
        } catch {
          return null;
        }
      }),
    );
    for (const lead of batch) if (lead) leads.push(lead);
  }
  return leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
