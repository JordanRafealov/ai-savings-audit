"use server";

import { buildPlan, sanitizeInputs, type BotId, type Inputs } from "@/lib/calc";
import { sendPlanEmail } from "@/lib/email";
import { insertLead } from "@/lib/leads";
import { allow } from "@/lib/rate-limit";

export type SavedPlan = {
  dollarsPerYear: number;
  hoursPerWeek: number;
  bots: { id: BotId; name: string; hoursPerWeek: number }[];
};

export type SubmitResult = { ok: true; emailed: boolean; plan: SavedPlan } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function submitLead(payload: {
  firstName: string;
  email: string;
  website?: string;
  inputs: Partial<Record<keyof Inputs, unknown>>;
}): Promise<SubmitResult> {
  const firstName = String(payload?.firstName ?? "").trim().slice(0, 80);
  const email = String(payload?.email ?? "").trim().toLowerCase().slice(0, 200);
  const plan = buildPlan(sanitizeInputs(payload?.inputs ?? {}));
  const saved: SavedPlan = {
    dollarsPerYear: plan.results.dollarsPerYear,
    hoursPerWeek: plan.results.hoursSavedPerWeek,
    bots: plan.bots.map(({ id, name, hoursPerWeek }) => ({ id, name, hoursPerWeek })),
  };

  // Honeypot: real visitors never see or fill this field.
  if (payload?.website) return { ok: true, emailed: false, plan: saved };
  if (!firstName) return { ok: false, error: "Add your first name so we know who the plan is for." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "That email doesn't look right. Mind checking it?" };
  if (!(await allow("lead", 8, 10 * 60 * 1000))) {
    return { ok: false, error: "That's a lot of plans in a row. Please try again in a few minutes." };
  }

  try {
    await insertLead({
      ...plan.inputs,
      firstName,
      email,
      hoursSavedPerWeek: plan.results.hoursSavedPerWeek,
      dollarsSavedPerYear: plan.results.dollarsPerYear,
    });
  } catch (error) {
    console.error("submitLead failed", error);
    return { ok: false, error: "We couldn't save that just now. Please try again in a moment." };
  }

  const emailed = await sendPlanEmail(email, firstName, plan);
  return { ok: true, emailed, plan: saved };
}
