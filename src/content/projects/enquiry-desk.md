---
title: Enquiry Desk
summary: Sorts incoming enquiries, drafts a reply, and waits for a person to approve before anything is sent.
type: Personal project
date: December 2026
kinds: [ai, automation, api]
tools: [TypeScript, Node.js, Fastify, SQLite, Zod, Gemini API]
part: My own project, built with Claude Code. The coaching centre and every sample enquiry are made up.
steps:
  - { name: Arrive, text: "A form or signed webhook sends an enquiry. Sending it twice saves it once." }
  - { name: Sort, text: "A model suggests a category, urgency and draft reply in a fixed shape." }
  - { name: Check, text: "Separate rules flag money, complaints, health, legal and urgent messages." }
  - { name: Approve, text: "A person edits, approves or rejects. Nothing is sent without them." }
  - { name: Send, text: "The reply goes out. If the result is unclear, a person checks instead of the system sending again." }
links:
  - { label: View code, url: "https://github.com/Rakshit-Droid/enquiry-desk" }
shots:
  - { image: ../../assets/projects/enquiry-desk-review.webp, alt: "Dashboard showing a refund enquiry flagged for care, with an editable draft reply and Approve and Reject buttons", caption: "A refund request, flagged and waiting for a person. Made-up data, demo mode." }
  - { image: ../../assets/projects/enquiry-desk-sent.webp, alt: "Dashboard showing an approved reply and its history from received to email sent", caption: "An approved reply with its full history. In demo mode the email is saved to a file." }
proves: [Webhooks and signatures, Job queues and retries, Checking AI output, Testing failures]
crystal: tablet
order: 1
draft: false
---

## The problem

Small teams answer the same kinds of questions all day, but a wrong automatic reply about money or health can do real harm. I wanted the typing to be automatic and the decision to stay with a person.

## Decisions

**The model suggests and the code decides.** It can only fill five fields, so even a fooled model can't send, approve or hide anything.

**Jobs live in the database.** If the server restarts, sorting picks up where it left off.

**Alerts retry, emails don't.** A repeated alert is a small annoyance. A repeated email reaches a customer.

## What went wrong

The retry wait was counted from before the model was called. A 30-second timeout used up the whole 5-second wait, so it tried again at once. The wait now starts when the attempt ends, and a test covers it.

## Result

All 20 automated tests pass, covering duplicate enquiries, timeouts, bad model answers, double clicks and restarts. On 20 made-up enquiries, the keyword safety net on its own flagged 6 of the 14 that needed care, which is why every reply needs approval.

**Not proven yet:** it runs in demo mode with canned replies. The Gemini, Discord and email connections are built but haven't been tested live, so there's no AI accuracy figure.
