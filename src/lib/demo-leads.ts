import { buildPlan, type Inputs } from "@/lib/calc";

/** Leads that must never show in the dashboard (old QA submissions and the first seed row). */
export const REMOVED_EMAILS = new Set(["qa-test+grokbuild@example.com", "test@grokbuild.app"]);

type DemoSeed = Inputs & { firstName: string; email: string; hoursAgo: number };

const SEEDS: DemoSeed[] = [
  { firstName: "Maya", email: "maya@brightloopstudio.com", businessType: "Agency", teamSize: 6, adminHours: 9, hourlyCost: 55, leadsPerMonth: 120, hoursAgo: 5 },
  { firstName: "Daniel", email: "daniel@harborphysio.com", businessType: "Clinic", teamSize: 12, adminHours: 8, hourlyCost: 40, leadsPerMonth: 300, hoursAgo: 29 },
  { firstName: "Priya", email: "priya@northstarcoaching.co", businessType: "Coach or consultant", teamSize: 2, adminHours: 12, hourlyCost: 90, leadsPerMonth: 60, hoursAgo: 52 },
  { firstName: "Marcus", email: "marcus@ridgelineplumbing.com", businessType: "Local service", teamSize: 9, adminHours: 7, hourlyCost: 35, leadsPerMonth: 220, hoursAgo: 76 },
  { firstName: "Elena", email: "elena@lunaandleaf.shop", businessType: "E-commerce", teamSize: 5, adminHours: 14, hourlyCost: 30, leadsPerMonth: 400, hoursAgo: 101 },
  { firstName: "Tom", email: "tom@pixelharbor.agency", businessType: "Agency", teamSize: 14, adminHours: 10, hourlyCost: 60, leadsPerMonth: 180, hoursAgo: 127 },
];

export type DemoLead = Inputs & {
  id: string;
  firstName: string;
  email: string;
  hoursSavedPerWeek: number;
  dollarsSavedPerYear: number;
  createdAt: string;
};

/** Six realistic demo leads spread over the past week, with savings from the same calculation as the live app. */
export function demoLeads(now = Date.now()): DemoLead[] {
  return SEEDS.map(({ firstName, email, hoursAgo, ...inputs }, i) => {
    const { results } = buildPlan(inputs);
    return {
      id: `demo-${i + 1}`,
      firstName,
      email,
      ...inputs,
      hoursSavedPerWeek: Math.round(results.hoursSavedPerWeek * 100) / 100,
      dollarsSavedPerYear: Math.round(results.dollarsPerYear * 100) / 100,
      createdAt: new Date(now - hoursAgo * 3_600_000).toISOString(),
    };
  });
}
