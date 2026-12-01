"use client";

import { useEffect, useRef, useState } from "react";
import { submitLead } from "@/app/actions";
import type { Inputs } from "@/lib/calc";
import { burstConfetti } from "./confetti";
import { formatHours, formatUsd } from "./format";
import { useReducedMotion } from "./hooks";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Status = "idle" | "sending" | "done";

export default function LeadCapture({
  inputs,
  dollarsPerYear,
  hoursPerWeek,
}: {
  inputs: Inputs;
  dollarsPerYear: number;
  hoursPerWeek: number;
}) {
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
      {status === "done" ? (
        <div className="capture-success" role="status">
          <div className="success-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h3 className="capture-title">Your plan is on its way.</h3>
          <p className="muted">
            Thanks{firstName.trim() ? `, ${firstName.trim()}` : ""}. Your audit is saved and your full plan for{" "}
            <span className="hl">{formatUsd(dollarsPerYear)}</span> a year in savings (estimate) is being put together.
          </p>
        </div>
      ) : (
        <>
          <p className="mono-label">YOUR FULL PLAN · FREE</p>
          <h3 className="capture-title">Get your full automation plan</h3>
          <p className="muted capture-sub">
            The step-by-step setup for your 3 bots, tuned to the {formatHours(hoursPerWeek)} hours a week you could get back.
          </p>
          <form className="capture-form" onSubmit={onSubmit} noValidate>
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
            <button type="submit" className="btn btn-orange btn-block" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send my plan"}
            </button>
            <p className={`form-error${error ? "" : " is-empty"}`} role="alert">
              {error ?? " "}
            </p>
            <p className="fineprint">No spam. One email with your plan. Unsubscribe anytime.</p>
          </form>
        </>
      )}
    </div>
  );
}
