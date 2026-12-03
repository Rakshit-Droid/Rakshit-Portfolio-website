---
title: Chit Fund Ledger
summary: Keeps a chit fund's book, from monthly payments and dues to the payout each member takes.
type: Public demo of a private app
date: "2026"
kinds: [app]
tools: [TypeScript, React, Vite, Tailwind CSS, TanStack Query, Recharts]
part: A separate demo of a private app, built with Claude Code. Every person, rate and amount in it is made up.
steps:
  - { name: Join, text: "Each member gets a page in the book with a plan and a start date." }
  - { name: Pay, text: "One payment is recorded once and fills every page that member holds." }
  - { name: Carry, text: "Anything short or extra moves into the next month." }
  - { name: Lift, text: "When a member takes their payout, dues are cut first and the account is cleared." }
  - { name: Check, text: "Lines that were hard to read on paper stay on a list until someone confirms them." }
links:
  - { label: Try the demo, url: "https://demo-chit-fund.vercel.app/" }
shots:
  - { image: ../../assets/projects/chit-fund-today.webp, alt: "Today screen listing who owes money, how much is outstanding and recent payments", caption: "What's owed today and who to remind. Made-up data." }
  - { image: ../../assets/projects/chit-fund-page.webp, alt: "One member's ledger page showing amounts paid, the payout taken in month nine and each monthly line", caption: "One member's page, with their payout and monthly lines. Made-up data." }
proves: [Money rules in code, Safe corrections, Protecting private data]
crystal: diamond
order: 3
draft: false
---

## The problem

In a chit fund, members pay every month and take turns receiving a payout. On paper, one payment can touch several pages, and a small mistake carries into every month after it.

## Decisions

**One payment, one receipt.** A payment can appear on several pages, so totals come from receipts and never from adding up the lines.

**Saving twice changes nothing.** A corrected receipt replaces itself instead of being counted again.

**Doubt stays visible.** An unclear entry is marked for checking instead of being treated as certain.

## Keeping the real records private

The original app holds real customers, so this is a separate copy. I removed the records, business name, login and real rates, then replaced the server with rules that run in your browser. What you change stays in your own tab.

## Result

You can record a payment, try a payout and reset it all. All 87 automated tests pass, including repeated saves, carried balances and undone payouts.
