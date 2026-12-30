"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_PLAN, analyze, sensitivity, createStore } = require("../lib/cobra");

test("default: COBRA premium is 102% of full cost", () => {
  const a = analyze();
  assert.equal(a.fullMonthlyCost, 900);
  assert.equal(a.cobraMonthlyPremium, 918);
  assert.equal(a.adminFeeMonthly, 18);
});
test("sticker shock multiple vs employee share", () => {
  assert.equal(analyze().stickerShockMultiple, 4.17);
});
test("default totals: marketplace wins over 9 months", () => {
  const a = analyze();
  assert.equal(a.cobra.total, 8662);
  assert.equal(a.marketplace.total, 7360);
  assert.equal(a.cheaper, "marketplace");
  assert.equal(a.difference, 1302);
});
test("deductible reset cost and break-even months", () => {
  const a = analyze();
  assert.equal(a.deductibleResetCost, 2100);
  assert.equal(a.breakEvenMonths, 5.6);
});
test("short gap favors COBRA via deductible carryover", () => {
  const a = analyze({ monthsNeeded: 3 });
  assert.equal(a.cheaper, "cobra");
});
test("months needed beyond event max are flagged uncovered", () => {
  const a = analyze({ monthsNeeded: 24 });
  assert.equal(a.monthsCovered, 18);
  assert.equal(a.monthsUncovered, 6);
  assert.equal(a.status, "exceeds-cobra-max");
});
test("divorce event allows 36 months", () => {
  const a = analyze({ qualifyingEvent: "divorce", monthsNeeded: 30 });
  assert.equal(a.monthsCovered, 30);
  assert.equal(a.monthsUncovered, 0);
});
test("election deadline is 60 days after coverage loss", () => {
  const a = analyze();
  assert.equal(a.timeline.electionDeadline, "2027-03-01");
  assert.equal(a.timeline.firstPaymentDeadline, "2027-04-15");
});
test("no care spend means no deductible reset cost", () => {
  const a = analyze({ expectedCareSpend: 0 });
  assert.equal(a.deductibleResetCost, 0);
  assert.equal(a.breakEvenMonths, 0);
});
test("expensive marketplace makes COBRA win", () => {
  assert.equal(analyze({ marketplaceMonthlyPremium: 1200 }).cheaper, "cobra");
});
test("validation rejects bad event and months", () => {
  assert.throws(() => analyze({ qualifyingEvent: "nope" }), /Validation/);
  assert.throws(() => analyze({ monthsNeeded: 0 }), /Validation/);
  assert.throws(() => analyze({ coverageLossDate: "31-12-2026" }), /Validation/);
});
test("sensitivity returns 8 rows with totals", () => {
  const rows = sensitivity();
  assert.equal(rows.length, 8);
  assert.ok(rows.every((r) => typeof r.cobraTotal === "number"));
});
test("store add/list/remove", () => {
  const s = createStore();
  const item = s.add("Gap plan", DEFAULT_PLAN);
  assert.equal(s.list().length, 1);
  assert.equal(item.analysis.cobraMonthlyPremium, 918);
  assert.equal(s.remove(item.id), true);
  assert.equal(s.list().length, 0);
  assert.equal(s.remove(999), false);
});
test("actions mention election deadline", () => {
  assert.ok(analyze().actions.some((x) => x.includes("2027-03-01")));
});
test("zero employee premium gives null sticker multiple", () => {
  assert.equal(analyze({ employeeMonthlyPremium: 0 }).stickerShockMultiple, null);
});
test("admin fee 0% equals full cost", () => {
  assert.equal(analyze({ adminFeePct: 0 }).cobraMonthlyPremium, 900);
});
