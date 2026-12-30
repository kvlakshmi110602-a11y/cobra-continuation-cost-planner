export interface CobraPlan {
  employeeMonthlyPremium: number;
  employerMonthlyContribution: number;
  adminFeePct: number;
  qualifyingEvent: "job-loss" | "reduced-hours" | "divorce" | "dependent-aging-out" | "employee-death";
  monthsNeeded: number;
  marketplaceMonthlyPremium: number;
  cobraDeductibleRemaining: number;
  marketplaceDeductible: number;
  expectedCareSpend: number;
  coverageLossDate: string;
}

export interface CobraAnalysis {
  cobraMonthlyPremium: number;
  fullMonthlyCost: number;
  stickerShockMultiple: number | null;
  monthsCovered: number;
  monthsUncovered: number;
  cobra: { premiumTotal: number; outOfPocket: number; total: number };
  marketplace: { premiumTotal: number; outOfPocket: number; total: number };
  deductibleResetCost: number;
  difference: number;
  cheaper: "cobra" | "marketplace" | "tie";
  breakEvenMonths: number | null;
  timeline: { coverageLossDate: string; electionDeadline: string; firstPaymentDeadline: string };
  status: string;
  score: number;
  actions: string[];
}
