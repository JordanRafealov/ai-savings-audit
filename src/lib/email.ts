import "server-only";
import type { Plan } from "@/lib/calc";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const hrs = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY?.trim());

/** Sends the plan through Resend. Returns false (and sends nothing) when RESEND_API_KEY is not set or the send fails. */
export async function sendPlanEmail(to: string, firstName: string, plan: Plan): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const { results, bots } = plan;
  const name = escapeHtml(firstName);
  const rows = bots
    .map(
      (b, i) =>
        `<tr><td style="padding:8px 0;color:#9d6bff;font-family:monospace">0${i + 1}</td>` +
        `<td style="padding:8px 12px"><strong>${b.name}</strong><br><span style="color:#666">${escapeHtml(b.line)}</span></td>` +
        `<td style="padding:8px 0;text-align:right;white-space:nowrap"><strong>${hrs(b.hoursPerWeek)} h/wk</strong></td></tr>`,
    )
    .join("");
  const html = `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#111">
<p>Hi ${name},</p>
<p>Here is your AI automation plan. Estimated savings: <strong>${usd.format(results.dollarsPerYear)} a year</strong>
(${hrs(results.hoursSavedPerWeek)} hours a week, about ${hrs(results.fullTimeHiresFreed)} full-time hires freed).</p>
<table style="width:100%;border-collapse:collapse">${rows}</table>
<p style="color:#666;font-size:13px">Every number is an estimate, capped at 60% of your team's admin time. We'll be in touch with the setup steps.</p>
</div>`;
  const text = [
    `Hi ${firstName},`,
    "",
    `Your AI automation plan: about ${usd.format(results.dollarsPerYear)} a year (${hrs(results.hoursSavedPerWeek)} h/wk).`,
    ...bots.map((b, i) => `0${i + 1} ${b.name}: ${hrs(b.hoursPerWeek)} h/wk`),
    "",
    "Every number is an estimate. We'll be in touch with the setup steps.",
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM?.trim() || "AI Savings Audit <onboarding@resend.dev>",
        to: [to],
        subject: `Your AI savings plan: ${usd.format(results.dollarsPerYear)} a year`,
        html,
        text,
      }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) console.error("sendPlanEmail failed", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (error) {
    console.error("sendPlanEmail failed", error);
    return false;
  }
}
