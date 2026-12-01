export const BUSINESS_TYPES = [
  "Agency",
  "Coach or consultant",
  "Local service",
  "E-commerce",
  "Clinic",
  "Other",
] as const;

export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_PHRASE: Record<BusinessType, string> = {
  Agency: "an agency",
  "Coach or consultant": "a coach or consultant",
  "Local service": "a local service business",
  "E-commerce": "an e-commerce brand",
  Clinic: "a clinic",
  Other: "a small business",
};

export type Inputs = {
  businessType: BusinessType;
  teamSize: number;
  adminHours: number;
  hourlyCost: number;
  leadsPerMonth: number;
};

export const LIMITS = {
  teamSize: { min: 1, max: 50, step: 1 },
  adminHours: { min: 1, max: 30, step: 1 },
  hourlyCost: { min: 15, max: 200, step: 5 },
  leadsPerMonth: { min: 0, max: 1000, step: 10 },
} as const;

export const DEFAULT_INPUTS: Inputs = {
  businessType: "Agency",
  teamSize: 8,
  adminHours: 10,
  hourlyCost: 45,
  leadsPerMonth: 150,
};

export const AUTOMATION_RATE = 0.6;
export const WORK_WEEKS_PER_YEAR = 48;
export const MINUTES_SAVED_PER_LEAD = 2;
export const WEEKS_PER_MONTH = WORK_WEEKS_PER_YEAR / 12;

export const CATEGORIES = [
  "Email and follow-ups",
  "Scheduling",
  "Lead response",
  "Reporting",
  "Content",
] as const;

export type Category = (typeof CATEGORIES)[number];

type AdminCategory = Exclude<Category, "Lead response">;

/** How each business type's automatable admin time splits across categories. Each row sums to 1. */
export const ADMIN_MIX: Record<BusinessType, Record<AdminCategory, number>> = {
  Agency: { "Email and follow-ups": 0.35, Scheduling: 0.15, Reporting: 0.3, Content: 0.2 },
  "Coach or consultant": { "Email and follow-ups": 0.3, Scheduling: 0.35, Reporting: 0.1, Content: 0.25 },
  "Local service": { "Email and follow-ups": 0.3, Scheduling: 0.4, Reporting: 0.15, Content: 0.15 },
  "E-commerce": { "Email and follow-ups": 0.4, Scheduling: 0.05, Reporting: 0.25, Content: 0.3 },
  Clinic: { "Email and follow-ups": 0.25, Scheduling: 0.5, Reporting: 0.15, Content: 0.1 },
  Other: { "Email and follow-ups": 0.35, Scheduling: 0.25, Reporting: 0.2, Content: 0.2 },
};

export type Slice = { category: Category; hoursPerWeek: number; dollarsPerYear: number };

export type Results = {
  adminHoursNow: number;
  leadHours: number;
  hoursNow: number;
  hoursSavedPerWeek: number;
  hoursAfter: number;
  dollarsPerYear: number;
  slices: Slice[];
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function sanitizeInputs(raw: Partial<Record<keyof Inputs, unknown>>): Inputs {
  const num = (v: unknown, key: keyof typeof LIMITS) => {
    const n = Number(v);
    const { min, max } = LIMITS[key];
    return Number.isFinite(n) ? clamp(Math.round(n), min, max) : DEFAULT_INPUTS[key];
  };
  const businessType = BUSINESS_TYPES.includes(raw.businessType as BusinessType)
    ? (raw.businessType as BusinessType)
    : "Other";
  return {
    businessType,
    teamSize: num(raw.teamSize, "teamSize"),
    adminHours: num(raw.adminHours, "adminHours"),
    hourlyCost: num(raw.hourlyCost, "hourlyCost"),
    leadsPerMonth: num(raw.leadsPerMonth, "leadsPerMonth"),
  };
}

export function calculate(inputs: Inputs): Results {
  const adminHoursNow = inputs.teamSize * inputs.adminHours;
  const adminSaved = adminHoursNow * AUTOMATION_RATE;
  const leadHours = (inputs.leadsPerMonth / WEEKS_PER_MONTH) * (MINUTES_SAVED_PER_LEAD / 60);
  const hoursSavedPerWeek = adminSaved + leadHours;
  // Lead handling today is sized so the 2 saved minutes respect the same 60% cap.
  const hoursNow = adminHoursNow + leadHours / AUTOMATION_RATE;
  const toDollars = (h: number) => h * inputs.hourlyCost * WORK_WEEKS_PER_YEAR;
  const mix = ADMIN_MIX[inputs.businessType];

  const slices: Slice[] = CATEGORIES.map((category) => {
    const hoursPerWeek = category === "Lead response" ? leadHours : adminSaved * mix[category];
    return { category, hoursPerWeek, dollarsPerYear: toDollars(hoursPerWeek) };
  });

  return {
    adminHoursNow,
    leadHours,
    hoursNow,
    hoursSavedPerWeek,
    hoursAfter: hoursNow - hoursSavedPerWeek,
    dollarsPerYear: toDollars(hoursSavedPerWeek),
    slices,
  };
}

export type BotId = "inbox" | "followup" | "booking" | "lead" | "report" | "content";

export type Bot = {
  id: BotId;
  name: string;
  line: string;
  hoursPerWeek: number;
  category: Category;
};

const BOT_META: Record<BotId, { name: string; category: Category; share: number; line: string }> = {
  inbox: { name: "Inbox Bot", category: "Email and follow-ups", share: 0.55, line: "Sorts your inbox, drafts replies and answers the routine questions for you." },
  followup: { name: "Follow-up Bot", category: "Email and follow-ups", share: 0.45, line: "Chases every quote, proposal and unpaid invoice so nothing slips." },
  booking: { name: "Booking Bot", category: "Scheduling", share: 1, line: "Books, confirms and reschedules meetings without the back-and-forth." },
  lead: { name: "Lead Bot", category: "Lead response", share: 1, line: "Replies to every new lead in seconds and qualifies them while you sleep." },
  report: { name: "Report Bot", category: "Reporting", share: 1, line: "Pulls your numbers together and sends a clean weekly report." },
  content: { name: "Content Bot", category: "Content", share: 1, line: "Turns one idea into a week of posts, emails and captions." },
};

const BOT_LINES: Partial<Record<BusinessType, Partial<Record<BotId, string>>>> = {
  Agency: {
    report: "Builds client reports from your ad and analytics data every Monday.",
    followup: "Chases client approvals, proposals and late invoices for you.",
  },
  "Coach or consultant": {
    booking: "Fills your calendar with discovery calls and sends reminders.",
    content: "Turns your session notes into posts, newsletters and lead magnets.",
  },
  "Local service": {
    booking: "Books jobs, confirms arrival windows and fills last-minute gaps.",
    lead: "Answers quote requests in seconds, before a competitor calls back.",
  },
  "E-commerce": {
    inbox: "Answers order, shipping and returns questions around the clock.",
    content: "Writes product descriptions, promos and email campaigns.",
  },
  Clinic: {
    booking: "Books patients, sends reminders and cuts no-shows.",
    inbox: "Handles appointment questions and intake forms automatically.",
  },
};

export function recommendBots(inputs: Inputs, results: Results): Bot[] {
  const hoursBy = new Map(results.slices.map((s) => [s.category, s.hoursPerWeek]));
  const bots: Bot[] = (Object.keys(BOT_META) as BotId[]).map((id) => {
    const meta = BOT_META[id];
    return {
      id,
      name: meta.name,
      category: meta.category,
      line: BOT_LINES[inputs.businessType]?.[id] ?? meta.line,
      hoursPerWeek: (hoursBy.get(meta.category) ?? 0) * meta.share,
    };
  });

  const biggest = [...results.slices].sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)[0].category;
  const topPick = bots
    .filter((b) => b.category === biggest)
    .sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)[0];
  const rest = bots
    .filter((b) => b.id !== topPick.id)
    .sort((a, b) => b.hoursPerWeek - a.hoursPerWeek)
    .slice(0, 2);
  return [topPick, ...rest];
}
