import React, { useState } from "react";
import type { CobraAnalysis, CobraPlan } from "../types";

// Source-only React/TypeScript mirror of the demo interface in
// public/index.html (not wired to a build tool; see README).
const DEFAULTS: CobraPlan = {
  employeeMonthlyPremium: 220,
  employerMonthlyContribution: 680,
  adminFeePct: 2,
  qualifyingEvent: "job-loss",
  monthsNeeded: 9,
  marketplaceMonthlyPremium: 540,
  cobraDeductibleRemaining: 400,
  marketplaceDeductible: 3000,
  expectedCareSpend: 2500,
  coverageLossDate: "2026-12-31",
};

export function CobraPlanner(): JSX.Element {
  const [plan, setPlan] = useState<CobraPlan>(DEFAULTS);
  const [result, setResult] = useState<CobraAnalysis | null>(null);
  const [error, setError] = useState<string>("");

  async function analyze(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plan),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(Object.values(data.fields ?? {}).join("; ") || "Validation failed");
      return;
    }
    setError("");
    setResult(data.analysis as CobraAnalysis);
  }

  const num = (field: keyof CobraPlan) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setPlan({ ...plan, [field]: Number(e.target.value) });

  return (
    <main>
      <h1>COBRA Continuation Cost Planner</h1>
      <form onSubmit={analyze}>
        <label>
          What you paid monthly ($)
          <input type="number" value={plan.employeeMonthlyPremium} onChange={num("employeeMonthlyPremium")} />
        </label>
        <label>
          What your employer paid monthly ($)
          <input type="number" value={plan.employerMonthlyContribution} onChange={num("employerMonthlyContribution")} />
        </label>
        <label>
          Months of coverage needed
          <input type="number" value={plan.monthsNeeded} onChange={num("monthsNeeded")} />
        </label>
        <label>
          Marketplace premium ($/month)
          <input type="number" value={plan.marketplaceMonthlyPremium} onChange={num("marketplaceMonthlyPremium")} />
        </label>
        <button type="submit">Compare COBRA vs marketplace</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && (
        <section aria-live="polite">
          <p>COBRA premium: ${result.cobraMonthlyPremium}/month (102% of full cost)</p>
          <p>COBRA total: ${result.cobra.total} · Marketplace total: ${result.marketplace.total}</p>
          <p>Cheaper option: {result.cheaper}. Elect by {result.timeline.electionDeadline}.</p>
          <ul>{result.actions.map((a) => <li key={a}>{a}</li>)}</ul>
        </section>
      )}
    </main>
  );
}
