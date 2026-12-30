# COBRA Continuation Cost Planner

A full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer, United States · vlakshmik1106@gmail.com).

It answers the post-job-change health coverage question — *"should I keep my old plan through COBRA, or switch to a marketplace plan?"* — by comparing the true COBRA premium (**102% of the full plan cost**, not just the employee share) against a marketplace premium, including the often-missed **deductible-reset cost** of switching, the break-even month where premium savings repay that reset, qualifying-event duration limits (18 vs 36 months), and the election/payment deadlines.

> Sample data only. COBRA figures and rules here are illustrative general concepts, not legal or benefits advice. No employer or customer data.

## Default example

You paid $220/month, your employer paid $680/month → full cost $900, so COBRA is **$918/month** (4.17× your old share). Over 9 months with $2,500 of expected care: COBRA totals **$8,662** ($8,262 premiums + $400 deductible left) vs marketplace **$7,360** ($4,860 premiums + $2,500 toward a fresh $3,000 deductible). Switching carries a $2,100 deductible-reset cost, repaid by the $378/month premium saving after about **5.6 months** — so a short gap favors COBRA, a longer one favors switching. Coverage lost Dec 31, 2026 → elect by **Mar 1, 2027** in this sample.

## Features

- COBRA premium from full cost + sample 2% admin fee, with sticker-shock multiple vs the old employee share
- Qualifying-event duration caps (18 months job loss/reduced hours; 36 months divorce/aging out/death) with uncovered-months flag
- Head-to-head totals: premiums + expected out-of-pocket under each deductible
- Deductible-reset cost and break-even months (null-safe when switching never pays back)
- Election timeline: 60-day election deadline, 45-day first-payment deadline, retroactive premium estimate
- Status bands + score and plain-language actions, including network-check reminder
- Sensitivity: 3/6/12/18-month gaps, marketplace premium ±20%, care spend doubled / zero
- Integer-cents money math, server-side validation with field errors, saved scenarios API
- Accessible form (labels, live region, focus styles, table captions)

## Tech stack

React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js REST API, Jest-style tests (run with Node's test runner), Git/GitHub, WCAG accessibility. MySQL/SQL Server would hold saved scenarios in production; this sample keeps them in memory.

## Architecture / flowchart

![Architecture diagram](docs/architecture.svg)

```mermaid
flowchart TD
  A[Accessible form: premiums, event, months, deductibles, care spend] --> B[POST /api/analyze]
  B --> C[Validate inputs]
  C --> D[Full cost = employee + employer share]
  D --> E[COBRA premium = 102% of full cost]
  E --> F[Cap months at event maximum 18 or 36]
  F --> G[COBRA total = premiums + deductible remaining]
  C --> H[Marketplace total = premiums + fresh deductible]
  G --> I[Difference + deductible-reset cost]
  H --> I
  I --> J[Break-even months + election deadlines + actions]
```

## How to run

No install step is needed for the demo interface or tests (Node.js only).

```bash
npm test    # run the test suite (16 tests)
npm start   # serve the demo interface
```

Then open **http://localhost:3039** on the same computer where you ran the command (localhost means that computer). `npm start` serves the clickable demo page (`public/index.html`); the React/TypeScript UI in `src/` mirrors it as source only and is not wired to a build tool. Try changing months needed to 3 — COBRA wins the short gap because your deductible progress carries over. Stop the server with Ctrl+C.

## API

- `GET /api/defaults` — default sample plan
- `POST /api/analyze` — analysis + sensitivity for a plan
- `GET /api/scenarios`, `POST /api/scenarios`, `DELETE /api/scenarios/:id` — saved scenarios (in memory)

## Author

Venkata Lakshmi Kothapalli — Full Stack Developer, United States · vlakshmik1106@gmail.com · Portfolio: https://venkata-lakshmi-kothapalli.netlify.app/
