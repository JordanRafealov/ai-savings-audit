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
  teamSize: { min: 1, max: 25, step: 1 },
  adminHours: { min: 1, max: 20, step: 1 },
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

/** Share of routine admin (email, scheduling, reporting, content) that bots take over. */
export const ADMIN_AUTOMATION_RATE = 0.5;
/** Hard ceiling: total savings never exceed this share of the team's admin time. */
export const SAVINGS_CAP = 0.6;
export const WORK_WEEKS_PER_YEAR = 48;
export const MINUTES_SAVED_PER_LEAD = 2;
export const WEEKS_PER_MONTH = WORK_WEEKS_PER_YEAR / 12;
export const FULL_TIME_HOURS_PER_YEAR = 1920;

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
  routineHours: number;
  leadHoursRaw: number;
  leadHours: number;
  leadCapped: boolean;
  hoursNow: number;
  hoursSavedPerWeek: number;
  hoursAfter: number;
  dollarsPerYear: number;
  capDollarsPerYear: number;
  fullTimeHiresFreed: number;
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

export function calculate(rawInputs: Inputs): Results {
  const inputs = sanitizeInputs(rawInputs);
  // Lead replies are part of the team's admin hours, so everything is measured against one pool.
  const adminHoursNow = inputs.teamSize * inputs.adminHours;
  const maxSaved = adminHoursNow * SAVINGS_CAP;
  const routineHours = adminHoursNow * ADMIN_AUTOMATION_RATE;
  const leadHoursRaw = (inputs.leadsPerMonth / WEEKS_PER_MONTH) * (MINUTES_SAVED_PER_LEAD / 60);
  const leadHours = Math.min(leadHoursRaw, maxSaved - routineHours);
  const hoursSavedPerWeek = routineHours + leadHours;
  const toDollars = (h: number) => h * inputs.hourlyCost * WORK_WEEKS_PER_YEAR;
  const mix = ADMIN_MIX[inputs.businessType];

  const slices: Slice[] = CATEGORIES.map((category) => {
    const hoursPerWeek = category === "Lead response" ? leadHours : routineHours * mix[category];
    return { category, hoursPerWeek, dollarsPerYear: toDollars(hoursPerWeek) };
  });

  return {
    adminHoursNow,
    routineHours,
    leadHoursRaw,
    leadHours,
    leadCapped: leadHoursRaw > leadHours + 1e-9,
    hoursNow: adminHoursNow,
    hoursSavedPerWeek,
    hoursAfter: adminHoursNow - hoursSavedPerWeek,
    dollarsPerYear: toDollars(hoursSavedPerWeek),
    capDollarsPerYear: toDollars(maxSaved),
    fullTimeHiresFreed: (hoursSavedPerWeek * WORK_WEEKS_PER_YEAR) / FULL_TIME_HOURS_PER_YEAR,
    slices,
  };
}

export type BotId = "inbox" | "booking" | "lead" | "report" | "content";

export type Bot = {
  id: BotId;
  name: string;
  line: string;
  category: Category;
  hoursPerWeek: number;
  dollarsPerYear: number;
};

/** Exactly one bot per donut category, so a bot card always shows the same hours as its slice. */
const BOT_FOR: Record<Category, { id: BotId; name: string; line: string }> = {
  "Email and follow-ups": { id: "inbox", name: "Inbox Bot", line: "Sorts your inbox, drafts replies and chases every quote, proposal and unpaid invoice." },
  Scheduling: { id: "booking", name: "Booking Bot", line: "Books, confirms and reschedules meetings without the back-and-forth." },
  "Lead response": { id: "lead", name: "Lead Bot", line: "Replies to every new lead in seconds and qualifies them while you sleep." },
  Reporting: { id: "report", name: "Report Bot", line: "Pulls your numbers together and sends a clean weekly report." },
  Content: { id: "content", name: "Content Bot", line: "Turns one idea into a week of posts, emails and captions." },
};

const BOT_LINES: Partial<Record<BusinessType, Partial<Record<BotId, string>>>> = {
  Agency: {
    report: "Builds client reports from your ad and analytics data every Monday.",
    inbox: "Triages client email and chases approvals, proposals and late invoices.",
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

/** The three biggest slices of the donut, each turned into its bot. Reads the slices as-is. */
export function recommendBots(inputs: Inputs, results: Results): Bot[] {
  return results.slices
    .map((slice, order) => ({ slice, order }))
    .sort((a, b) => b.slice.hoursPerWeek - a.slice.hoursPerWeek || a.order - b.order)
    .slice(0, 3)
    .map(({ slice }) => {
      const meta = BOT_FOR[slice.category];
      return {
        id: meta.id,
        name: meta.name,
        line: BOT_LINES[inputs.businessType]?.[meta.id] ?? meta.line,
        category: slice.category,
        hoursPerWeek: slice.hoursPerWeek,
        dollarsPerYear: slice.dollarsPerYear,
      };
    });
}

export type Plan = { inputs: Inputs; results: Results; bots: Bot[] };

/** The single calculation behind the headline, donut, bot cards, saved lead and plan email. */
export function buildPlan(rawInputs: Inputs): Plan {
  const inputs = sanitizeInputs(rawInputs);
  const results = calculate(inputs);
  return { inputs, results, bots: recommendBots(inputs, results) };
}
