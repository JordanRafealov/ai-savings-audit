"use client";

import { useEffect, useRef, useState } from "react";
import { submitLead, type SavedPlan } from "@/app/actions";
import type { Plan } from "@/lib/calc";
import BotIcon from "./BotIcon";
import { burstConfetti } from "./confetti";
import { formatHours, formatUsd } from "./format";
import { useCountUp, useReducedMotion } from "./hooks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Status = "idle" | "sending" | "done";

/** Counts up from zero once mounted, so the plan visibly builds itself on screen. */
function useCountFromZero(target: number, delay: number, duration: number): number {
  const [go, setGo] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setGo(true), delay);
    return () => window.clearTimeout(t);
  }, [delay]);
  return useCountUp(go ? target : 0, duration);
}

function PlanRow({ bot, index, max }: { bot: SavedPlan["bots"][number]; index: number; max: number }) {
  const delay = 250 + index * 260;
  const hours = useCountFromZero(bot.hoursPerWeek, delay, 900);
  return (
    <li className="plan-row" style={{ "--d": `${delay}ms`, "--s": bot.hoursPerWeek / max } as React.CSSProperties}>
      <span className="plan-icon">
        <BotIcon id={bot.id} />
      </span>
      <span className="plan-name">{bot.name}</span>
      <span className="plan-track" aria-hidden="true">
        <span className="plan-fill" />
      </span>
      <span className="plan-hours">
        {formatHours(hours)}
        <small>h/wk</small>
      </span>
    </li>
  );
}

function MiniPlan({ plan }: { plan: SavedPlan }) {
  const max = Math.max(...plan.bots.map((b) => b.hoursPerWeek), 0.1);
  const totalDelay = 250 + plan.bots.length * 260;
  const dollars = useCountFromZero(plan.dollarsPerYear, totalDelay, 1100);
  return (
    <div className="mini-plan" aria-label="Your mini plan">
      <div className="mini-plan-head">
        <span className="mono-label">YOUR MINI PLAN · 3 BOTS</span>
        <span className="est-tag">ESTIMATE</span>
      </div>
      <ol className="plan-list">
        {plan.bots.map((bot, i) => (
          <PlanRow key={bot.id} bot={bot} index={i} max={max} />
        ))}
      </ol>
      <div className="plan-total" style={{ "--d": `${totalDelay}ms` } as React.CSSProperties}>
        <span className="mono-label">TOTAL SAVED PER YEAR</span>
        <strong className="plan-total-num">{formatUsd(dollars)}</strong>
        <span className="plan-total-sub">{formatHours(plan.hoursPerWeek)} hours back every week</span>
      </div>
    </div>
  );
}

export default function LeadCapture({ plan }: { plan: Plan }) {
  const { inputs, results } = plan;
  const [saved, setSaved] = useState<SavedPlan | null>(null);
  const [emailed, setEmailed] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  const emailInvalid = touched && email.length > 0 && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    if (status === "done" && !reduced && canvasRef.current) {
      void burstConfetti(canvasRef.current);
    }
  }, [status, reduced]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!firstName.trim()) return setError("Add your first name so we know who the plan is for.");
    if (!EMAIL_RE.test(email.trim())) return setError("That email doesn't look right. Mind checking it?");
    setStatus("sending");
    try {
      const res = await submitLead({ firstName, email, website, inputs });
      if (res.ok) {
        setSaved(res.plan);
        setEmailed(res.emailed);
        setStatus("done");
      } else {
        setError(res.error);
        setStatus("idle");
      }
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setStatus("idle");
    }
  }

  return (
    <div className="card capture-card" data-reveal>
      <canvas ref={canvasRef} className="confetti" aria-hidden="true" />
      {status === "done" && saved ? (
        <div className="capture-success" role="status">
          <div className="success-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h3 className="capture-title">Your plan is saved, we&apos;ll be in touch.</h3>
          <p className="muted">
            Thanks{firstName.trim() ? `, ${firstName.trim()}` : ""}. Here&apos;s the short version.
            {emailed ? ` We also emailed a copy to ${email.trim()}.` : ""}
          </p>
          <MiniPlan plan={saved} />
        </div>
      ) : (
        <>
          <p className="mono-label">YOUR FULL PLAN · FREE</p>
          <h3 className="capture-title">Get your full automation plan</h3>
          <p className="muted capture-sub">
            Save your audit and we&apos;ll follow up with the setup for your 3 bots, tuned to the{" "}
            {formatHours(results.hoursSavedPerWeek)} hours a week you could get back.
          </p>
          <form className="capture-form" onSubmit={onSubmit} noValidate aria-busy={status === "sending"}>
            <label className="field">
              <span className="field-label">First name</span>
              <input
                className="input"
                name="firstName"
                autoComplete="given-name"
                placeholder="Jordan"
                maxLength={80}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                disabled={status === "sending"}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Email</span>
              <input
                className={`input${emailInvalid ? " is-invalid" : ""}`}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@business.com"
                maxLength={200}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                aria-invalid={emailInvalid || undefined}
                disabled={status === "sending"}
                required
              />
            </label>
            <input
              className="hp"
              tabIndex={-1}
              autoComplete="off"
              name="website"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-block" disabled={status === "sending"}>
              {status === "sending" ? "Saving your plan…" : "Save my plan"}
            </button>
            <p className={`form-error${error ? "" : " is-empty"}`} role="alert">
              {error ?? " "}
            </p>
            <p className="fineprint">No spam. We save your plan and a real person follows up.</p>
          </form>
        </>
      )}
    </div>
  );
}
