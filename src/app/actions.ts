"use server";

import { calculate, sanitizeInputs, type Inputs } from "@/lib/calc";
import { insertLead } from "@/lib/leads";
import { allow } from "@/lib/rate-limit";

export type SubmitResult = { ok: true } | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function submitLead(payload: {
  firstName: string;
  email: string;
  website?: string;
  inputs: Partial<Record<keyof Inputs, unknown>>;
}): Promise<SubmitResult> {
  const firstName = String(payload?.firstName ?? "").trim().slice(0, 80);
  const email = String(payload?.email ?? "").trim().toLowerCase().slice(0, 200);

  // Honeypot: real visitors never see or fill this field.
  if (payload?.website) return { ok: true };
  if (!firstName) return { ok: false, error: "Add your first name so we know who the plan is for." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "That email doesn't look right. Mind checking it?" };
  if (!(await allow("lead", 8, 10 * 60 * 1000))) {
    return { ok: false, error: "That's a lot of plans in a row. Please try again in a few minutes." };
  }

  const inputs = sanitizeInputs(payload?.inputs ?? {});
  const results = calculate(inputs);

  try {
    await insertLead({
      ...inputs,
      firstName,
      email,
      hoursSavedPerWeek: results.hoursSavedPerWeek,
      dollarsSavedPerYear: results.dollarsPerYear,
    });
    return { ok: true };
  } catch (error) {
    console.error("submitLead failed", error);
    return { ok: false, error: "We couldn't save that just now. Please try again in a moment." };
  }
}
