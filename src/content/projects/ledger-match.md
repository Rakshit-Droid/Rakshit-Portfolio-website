---
title: Ledger Match
summary: Finds which bank payment settles which invoice, says why, and leaves the doubtful ones to a person.
type: Personal project
date: December 2026
kinds: [automation, app]
tools: [TypeScript, Vite, Web Workers, Cloudflare Workers]
part: My own project, built with Claude Code. Every customer, payment and invoice in the sample is made up.
steps:
  - { name: Load, text: "Open the sample books, or your own two CSV files." }
  - { name: Clean, text: "Dates and amounts are read exactly. Rows that can't be read are listed, never dropped." }
  - { name: Match, text: "Invoice numbers come first, then the customer and the exact amount." }
  - { name: Review, text: "Doubtful payments wait for a person, with a reason and the likely answers." }
  - { name: Download, text: "The result covers every match, open payment and unpaid invoice." }
links:
  - { label: Try Ledger Match, url: "https://ledger-match.rakshit-raj.workers.dev/" }
shots:
  - { image: ../../assets/projects/ledger-match-books.webp, alt: "A bank statement and an invoice list on a green desk, joined by threads", caption: "Each thread joins a payment to its invoice. Made-up data." }
  - { image: ../../assets/projects/ledger-match-review.webp, alt: "Payments that need a person, with one open showing the reason and two possible answers", caption: "A doubtful payment, why it stopped, and the choices. Made-up data." }
proves: [Cleaning messy data, Explainable rules, Measuring results]
crystal: kite
order: 5
draft: false
---

## The problem

Bank statements and invoices rarely agree. Names get cut short, numbers are missing, one payment covers three invoices, and someone pays twice.

## Decisions

**Never guess.** If two invoices fit equally well, the payment goes to a person. The amount alone is never enough.

**Every match has a reason.** It uses fixed rules, so the same files always give the same answer, whatever order their rows are in.

**Exact money.** Amounts are counted in whole paise, so rounding can't lose any.

**Nothing is uploaded.** Matching happens in your browser, and the site is blocked from sending data out.

## What went wrong

A test found that when a bank cut a name down to its first word, the customer with the shorter name won. Now customers who share that word are a tie, and a person decides.

## Result

I froze the rules, then ran them once on 30 made-up sets kept aside, 2,438 payments in all. They matched 1,563 alone with none wrong, left 710 for a person and left 165 open. Of those 165, 13 did have an invoice.

All 22 automated tests pass.

**Not proven yet:** both groups of sets come from my own generator, so real bank text will be messier. It handles one currency at a time.