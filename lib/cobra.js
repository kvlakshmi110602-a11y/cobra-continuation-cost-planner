"use strict";
// COBRA Continuation Cost Planner core — pure functions, integer cents.
// Sample data only. COBRA rules shown (102% of full cost, 18/36-month
// durations, 60-day election window) are illustrative general concepts,
// not legal or benefits advice.

const EVENTS = {
  "job-loss": { label: "Job loss / termination", maxMonths: 18 },
  "reduced-hours": { label: "Reduction in hours", maxMonths: 18 },
  "divorce": { label: "Divorce / legal separation", maxMonths: 36 },
  "dependent-aging-out": { label: "Dependent child aging out", maxMonths: 36 },
  "employee-death": { label: "Death of covered employee", maxMonths: 36 },
};

const DEFAULT_PLAN = {
  employeeMonthlyPremium: 220,   // $/month the employee used to pay
  employerMonthlyContribution: 680, // $/month the employer used to pay
  adminFeePct: 2,                // sample admin fee on full cost (102% total)
  qualifyingEvent: "job-loss",
  monthsNeeded: 9,               // months of coverage needed
  marketplaceMonthlyPremium: 540,
  cobraDeductibleRemaining: 400, // deductible still owed if staying on COBRA
  marketplaceDeductible: 3000,   // fresh deductible if switching
  expectedCareSpend: 2500,       // expected remaining care costs ($)
  coverageLossDate: "2026-12-31",
};

const cents = (d) => Math.round(Number(d) * 100);
const dollars = (c) => Math.round(c) / 100;

function addDays(iso, days) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function validate(input = {}) {
  const p = { ...DEFAULT_PLAN, ...input };
  const errors = {};
  const money = ["employeeMonthlyPremium", "employerMonthlyContribution",
    "marketplaceMonthlyPremium", "cobraDeductibleRemaining",
    "marketplaceDeductible", "expectedCareSpend"];
  for (const f of money)
    if (!Number.isFinite(Number(p[f])) || Number(p[f]) < 0)
      errors[f] = "Must be a number of $0 or more";
  if (!errors.employeeMonthlyPremium && !errors.employerMonthlyContribution &&
      cents(p.employeeMonthlyPremium) + cents(p.employerMonthlyContribution) <= 0)
    errors.employeeMonthlyPremium = "Full plan cost must be more than $0";
  if (!Number.isFinite(Number(p.adminFeePct)) || Number(p.adminFeePct) < 0 || Number(p.adminFeePct) > 10)
    errors.adminFeePct = "Must be 0–10%";
  if (!EVENTS[p.qualifyingEvent])
    errors.qualifyingEvent = "Unknown qualifying event";
  if (!Number.isInteger(Number(p.monthsNeeded)) || Number(p.monthsNeeded) < 1 || Number(p.monthsNeeded) > 36)
    errors.monthsNeeded = "Must be a whole number of months, 1–36";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.coverageLossDate)) ||
      Number.isNaN(Date.parse(p.coverageLossDate)))
    errors.coverageLossDate = "Must be a valid YYYY-MM-DD date";
  if (Object.keys(errors).length) {
    const err = new Error("Validation failed");
    err.errors = errors;
    throw err;
  }
  for (const f of [...money, "adminFeePct", "monthsNeeded"]) p[f] = Number(p[f]);
  return p;
}

function analyze(input = {}) {
  const p = validate(input);
  const event = EVENTS[p.qualifyingEvent];
  const fullCost = cents(p.employeeMonthlyPremium) + cents(p.employerMonthlyContribution);
  const cobraMonthly = Math.round(fullCost * (1 + p.adminFeePct / 100));
  const adminFee = cobraMonthly - fullCost;
  const stickerShockMultiple = cents(p.employeeMonthlyPremium) > 0
    ? Math.round((cobraMonthly / cents(p.employeeMonthlyPremium)) * 100) / 100 : null;

  const monthsCovered = Math.min(p.monthsNeeded, event.maxMonths);
  const monthsUncovered = p.monthsNeeded - monthsCovered;
  const care = cents(p.expectedCareSpend);
  const cobraOop = Math.min(cents(p.cobraDeductibleRemaining), care);
  const marketplaceOop = Math.min(cents(p.marketplaceDeductible), care);
  const deductibleResetCost = Math.max(0, marketplaceOop - cobraOop);

  const cobraTotal = cobraMonthly * monthsCovered + cobraOop;
  const marketplaceTotal = cents(p.marketplaceMonthlyPremium) * monthsCovered + marketplaceOop;
  const difference = cobraTotal - marketplaceTotal; // >0 => marketplace cheaper
  const cheaper = difference > 0 ? "marketplace" : difference < 0 ? "cobra" : "tie";

  // If marketplace premium is lower but the deductible reset costs extra
  // upfront, how many months until the premium savings repay the reset?
  const monthlySaving = cobraMonthly - cents(p.marketplaceMonthlyPremium);
  let breakEvenMonths = null;
  if (deductibleResetCost === 0) breakEvenMonths = 0;
  else if (monthlySaving > 0)
    breakEvenMonths = Math.round((deductibleResetCost / monthlySaving) * 10) / 10;

  const electionDeadline = addDays(p.coverageLossDate, 60);
  const firstPaymentDeadline = addDays(electionDeadline, 45);
  const retroactivePremiumDue = cobraMonthly * 2; // ~2 months owed at election

  let status, score;
  if (monthsUncovered > 0) { status = "exceeds-cobra-max"; score = 35; }
  else if (cheaper === "cobra") { status = "cobra-wins"; score = 85; }
  else if (breakEvenMonths !== null && breakEvenMonths > monthsCovered) {
    status = "cobra-wins-short-term"; score = 70;
  } else if (difference > cobraTotal * 0.25) { status = "marketplace-wins-big"; score = 90; }
  else { status = "marketplace-wins"; score = 75; }

  const actions = [];
  if (monthsUncovered > 0)
    actions.push(`COBRA covers at most ${event.maxMonths} months for this event; plan other coverage for the remaining ${monthsUncovered} month(s).`);
  if (cheaper === "marketplace")
    actions.push(`Marketplace saves about $${dollars(difference).toLocaleString()} over ${monthsCovered} month(s), even after the $${dollars(deductibleResetCost).toLocaleString()} deductible-reset cost.`);
  if (cheaper === "cobra")
    actions.push(`Keeping COBRA is about $${dollars(-difference).toLocaleString()} cheaper over ${monthsCovered} month(s) — mainly because your deductible progress carries over.`);
  if (breakEvenMonths !== null && breakEvenMonths > 0)
    actions.push(`The marketplace premium savings repay the deductible reset after about ${breakEvenMonths} month(s); shorter gaps favor COBRA.`);
  actions.push(`Elect by ${electionDeadline} (60 days after coverage loss in this sample) or the COBRA option disappears; coverage is retroactive if you elect and pay.`);
  actions.push("Check doctors, prescriptions, and any ongoing treatment in the marketplace network before switching — network loss is not in these numbers.");

  return {
    event: { key: p.qualifyingEvent, label: event.label, maxMonths: event.maxMonths },
    fullMonthlyCost: dollars(fullCost),
    cobraMonthlyPremium: dollars(cobraMonthly),
    adminFeeMonthly: dollars(adminFee),
    stickerShockMultiple,
    monthsNeeded: p.monthsNeeded, monthsCovered, monthsUncovered,
    cobra: { premiumTotal: dollars(cobraMonthly * monthsCovered), outOfPocket: dollars(cobraOop), total: dollars(cobraTotal) },
    marketplace: { premiumTotal: dollars(cents(p.marketplaceMonthlyPremium) * monthsCovered), outOfPocket: dollars(marketplaceOop), total: dollars(marketplaceTotal) },
    deductibleResetCost: dollars(deductibleResetCost),
    difference: dollars(difference), cheaper, breakEvenMonths,
    timeline: { coverageLossDate: p.coverageLossDate, electionDeadline, firstPaymentDeadline, retroactivePremiumDue: dollars(retroactivePremiumDue) },
    status, score, actions,
    disclaimer: "Sample data only; illustrative COBRA concepts, not legal or benefits advice.",
  };
}

function sensitivity(input = {}) {
  const p = validate(input);
  const rows = [];
  for (const m of [3, 6, 12, 18])
    rows.push({ label: `Coverage needed: ${m} months`, ...pick(analyze({ ...p, monthsNeeded: m })) });
  rows.push({ label: "Marketplace premium −20%", ...pick(analyze({ ...p, marketplaceMonthlyPremium: p.marketplaceMonthlyPremium * 0.8 })) });
  rows.push({ label: "Marketplace premium +20%", ...pick(analyze({ ...p, marketplaceMonthlyPremium: p.marketplaceMonthlyPremium * 1.2 })) });
  rows.push({ label: "Expected care spend doubled", ...pick(analyze({ ...p, expectedCareSpend: p.expectedCareSpend * 2 })) });
  rows.push({ label: "No expected care spend", ...pick(analyze({ ...p, expectedCareSpend: 0 })) });
  return rows;
}
function pick(a) {
  return { cobraTotal: a.cobra.total, marketplaceTotal: a.marketplace.total, cheaper: a.cheaper, difference: a.difference };
}

function createStore() {
  let nextId = 1;
  const items = [];
  return {
    list: () => items.slice(),
    add(name, plan) {
      if (!name || !String(name).trim()) {
        const e = new Error("Validation failed"); e.errors = { name: "Name is required" }; throw e;
      }
      const item = { id: nextId++, name: String(name).trim(), plan: validate(plan), analysis: analyze(plan) };
      items.push(item);
      return item;
    },
    remove(id) {
      const i = items.findIndex((x) => x.id === Number(id));
      if (i < 0) return false;
      items.splice(i, 1);
      return true;
    },
  };
}

module.exports = { EVENTS, DEFAULT_PLAN, validate, analyze, sensitivity, createStore };
