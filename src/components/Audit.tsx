"use client";

import { useMemo, useState } from "react";
import {
  ADMIN_AUTOMATION_RATE,
  ADMIN_MIX,
  BUSINESS_PHRASE,
  BUSINESS_TYPES,
  DEFAULT_INPUTS,
  FULL_TIME_HOURS_PER_YEAR,
  LIMITS,
  SAVINGS_CAP,
  WORK_WEEKS_PER_YEAR,
  buildPlan,
  type Inputs,
} from "@/lib/calc";
import Bars from "./Bars";
import BotIcon from "./BotIcon";
import Donut from "./Donut";
import LeadCapture from "./LeadCapture";
import Slider from "./Slider";
import { formatHires, formatHours, formatInt, formatUsd } from "./format";
import { useCountUp, useScrollReveal } from "./hooks";

export default function Audit() {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const plan = useMemo(() => buildPlan(inputs), [inputs]);
  const { results, bots } = plan;
  useScrollReveal();

  const dollars = useCountUp(results.dollarsPerYear);
  const hours = useCountUp(results.hoursSavedPerWeek);
  const hires = useCountUp(results.fullTimeHiresFreed);

  const set = <K extends keyof Inputs>(key: K) => (value: Inputs[K]) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const mix = ADMIN_MIX[inputs.businessType];

  return (
    <>
      <main>
        <section className="hero">
          <div className="hero-glow" aria-hidden="true" />
          <div className="container hero-inner">
            <p className="mono-label hero-label rise" style={{ "--d": "0ms" } as React.CSSProperties}>
              <span className="dot" aria-hidden="true" />
              FREE TOOL · 60 SECONDS · NO SIGNUP
            </p>
            <h1 className="hero-title rise" style={{ "--d": "80ms" } as React.CSSProperties}>
              How much is <span className="purple">busywork</span> costing you?
            </h1>
            <p className="hero-sub rise" style={{ "--d": "160ms" } as React.CSSProperties}>
              Move 4 sliders. See your hours and dollars back, live.
            </p>
          </div>
        </section>

        <section id="calculator" className="section calc-section">
          <div className="container">
            <div className="section-head section-head-inline">
              <p className="mono-label">STEP 01 · YOUR BUSINESS</p>
              <h2 className="section-title section-title-sm">Your savings, live</h2>
            </div>

            <div className="calc-grid">
              <div className="card inputs-card" data-reveal>
                <fieldset className="chips-field">
                  <legend className="slider-label">Business type</legend>
                  <div className="chips" role="radiogroup" aria-label="Business type">
                    {BUSINESS_TYPES.map((t) => (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={inputs.businessType === t}
                        className={`chip${inputs.businessType === t ? " is-active" : ""}`}
                        onClick={() => set("businessType")(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <Slider
                  label="Team size"
                  value={inputs.teamSize}
                  {...LIMITS.teamSize}
                  format={(v) => (v === 1 ? "1 person" : `${v} people`)}
                  onChange={set("teamSize")}
                />
                <Slider
                  label="Admin hours per person, weekly"
                  hint="Email, scheduling, lead replies, reports"
                  value={inputs.adminHours}
                  {...LIMITS.adminHours}
                  format={(v) => `${v} h/wk`}
                  onChange={set("adminHours")}
                />
                <Slider
                  label="Average hourly cost of that time"
                  value={inputs.hourlyCost}
                  {...LIMITS.hourlyCost}
                  format={(v) => `$${v}/hr`}
                  onChange={set("hourlyCost")}
                />
                <Slider
                  label="New leads per month"
                  value={inputs.leadsPerMonth}
                  {...LIMITS.leadsPerMonth}
                  format={(v) => `${formatInt(v)}/mo`}
                  onChange={set("leadsPerMonth")}
                />
              </div>

              <div className="card results-card" data-reveal>
                <div className="result-hero">
                  <div className="result-top">
                    <span className="mono-label">SAVED PER YEAR</span>
                    <span className="est-tag">ESTIMATE</span>
                  </div>
                  <div className="big-number" aria-live="polite" aria-atomic="true">
                    {formatUsd(dollars)}
                  </div>
                  <div className="result-secondary">
                    <div>
                      <div className="mid-number">
                        {formatHours(hours)}
                        <span className="unit">hrs</span>
                      </div>
                      <span className="mono-label">PER WEEK · EST.</span>
                    </div>
                    <div>
                      <div className="mid-number">
                        {formatHires(hires)}
                        <span className="unit">{Math.round(results.fullTimeHiresFreed * 10) === 10 ? "hire" : "hires"}</span>
                      </div>
                      <span className="mono-label">FULL-TIME HIRES FREED · EST.</span>
                    </div>
                  </div>
                </div>

                <div className="divider" />

                <Donut slices={results.slices} totalHours={results.hoursSavedPerWeek} />

                <div className="divider" />

                <Bars now={results.hoursNow} after={results.hoursAfter} />

                <details className="how">
                  <summary>
                    <span>How we calculate this</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <div className="how-body">
                    <p>
                      <span className="mono">Routine admin saved / week</span> = team size × admin hours × {ADMIN_AUTOMATION_RATE}
                      <br />
                      <span className="formula">
                        {inputs.teamSize} × {inputs.adminHours} × {ADMIN_AUTOMATION_RATE} = {formatHours(results.routineHours)}h
                      </span>
                    </p>
                    <p>
                      <span className="mono">Lead response</span> = 2 minutes saved per lead
                      <br />
                      <span className="formula">
                        {formatInt(inputs.leadsPerMonth)} leads ÷ 4 weeks × 2 min = {formatHours(results.leadHoursRaw)}h
                        {results.leadCapped ? ` → capped at ${formatHours(results.leadHours)}h` : ""}
                      </span>
                    </p>
                    <p>
                      <span className="mono">Cap</span> = total savings never exceed {Math.round(SAVINGS_CAP * 100)}% of
                      team size × admin hours × hourly cost × {WORK_WEEKS_PER_YEAR} weeks
                      <br />
                      <span className="formula">
                        {formatHours(results.hoursSavedPerWeek)}h of {formatHours(results.adminHoursNow)}h ={" "}
                        {Math.round((results.hoursSavedPerWeek / results.adminHoursNow) * 100)}% · ceiling{" "}
                        {formatUsd(results.capDollarsPerYear)}
                      </span>
                      <span className="note">Some admin always needs a human, so we never count more than {Math.round(SAVINGS_CAP * 100)}%.</span>
                    </p>
                    <p>
                      <span className="mono">Dollars / year</span> = hours saved / week × hourly cost × {WORK_WEEKS_PER_YEAR} weeks
                      <br />
                      <span className="formula">
                        {formatHours(results.hoursSavedPerWeek)} × ${inputs.hourlyCost} × {WORK_WEEKS_PER_YEAR} ={" "}
                        {formatUsd(results.dollarsPerYear)}
                      </span>
                    </p>
                    <p>
                      <span className="mono">Full-time hires freed</span> = hours saved / year ÷ {formatInt(FULL_TIME_HOURS_PER_YEAR)}
                      <br />
                      <span className="formula">
                        {formatHours(results.hoursSavedPerWeek)} × {WORK_WEEKS_PER_YEAR} ÷ {formatInt(FULL_TIME_HOURS_PER_YEAR)} ={" "}
                        {formatHires(results.fullTimeHiresFreed)}
                      </span>
                    </p>
                    <p className="note">
                      Routine admin is split for a typical
                      {" "}{BUSINESS_PHRASE[inputs.businessType].replace(/^an? /, "")}: email and
                      follow-ups {Math.round(mix["Email and follow-ups"] * 100)}%, scheduling{" "}
                      {Math.round(mix.Scheduling * 100)}%, reporting {Math.round(mix.Reporting * 100)}%, content{" "}
                      {Math.round(mix.Content * 100)}%. Each bot below shows exactly its slice of the chart. Every number
                      here is an estimate, not a guarantee.
                    </p>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="section-head" data-reveal>
              <p className="mono-label">STEP 02 · YOUR STACK</p>
              <h2 className="section-title">Your 3 AI bots</h2>
              <p className="section-sub">Picked for {BUSINESS_PHRASE[inputs.businessType]}, starting with your biggest time sink.</p>
            </div>
            <div className="bots">
              {bots.map((bot, i) => (
                <article
                  key={i}
                  className={`card bot-card${i === 0 ? " is-top" : ""}`}
                  data-reveal
                  style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
                >
                  <div key={bot.id} className="bot-inner">
                    <div className="bot-head">
                      <div className="bot-icon">
                        <BotIcon id={bot.id} />
                      </div>
                      {i === 0 ? (
                        <span className="badge-start">Start here</span>
                      ) : (
                        <span className="bot-rank">0{i + 1}</span>
                      )}
                    </div>
                    <h3 className="bot-name">{bot.name}</h3>
                    <p className="bot-line">{bot.line}</p>
                    <div className="bot-foot">
                      <span className="mono-label">{bot.category.toUpperCase()}</span>
                      <span className="bot-save">
                        saves about <strong>{formatHours(bot.hoursPerWeek)} hours</strong> a week
                        <span className="est-inline"> · est.</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section capture-section">
          <div className="container capture-container">
            <LeadCapture plan={plan} />
          </div>
        </section>
      </main>

      <footer className="footer">
        <span className="mono-label">Built live with Grok Build</span>
      </footer>
    </>
  );
}
