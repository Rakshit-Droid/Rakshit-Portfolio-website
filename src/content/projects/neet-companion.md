---
title: NEET Companion
summary: Turns years of counselling results into an ordered college list for each admission round.
type: Live product, built with a partner
date: "2026"
kinds: [app]
tools: [Next.js, React Native for Web, Expo, PostgreSQL, Railway]
part: Built together with my partner, from planning and data to the website, app and sales. We used AI coding tools, mainly Claude Code.
steps:
  - { name: Collect, text: "Past counselling results come from official archives." }
  - { name: Rank, text: "A fixed algorithm takes rank, category, state and priorities." }
  - { name: Group, text: "Colleges are sorted into Safe, Moderate and Reach." }
  - { name: Order, text: "Each counselling round gets its own ordered list." }
links:
  - { label: Visit the website, url: "https://neetcompanion.com/" }
  - { label: Open the app, url: "https://app.neetcompanion.com/" }
shots:
  - { image: ../../assets/projects/neet-companion-home.webp, alt: "NEET Companion home page with the rank predictor", caption: "The free rank predictor on the home page." }
  - { image: ../../assets/projects/neet-companion-list.webp, alt: "Choice-filling section with an example ordered list of colleges marked Reach, Moderate and Safe", caption: "The choice list, the paid part of the product. Example order." }
proves: [Working with real data, Shipping a product, Pricing decisions]
crystal: spire
order: 2
draft: false
---

## The problem

In medical admissions, a badly ordered choice list can cost a student a seat. The past results that would help are public but hard to use.

## Decisions

**One list for each round.** Cutoffs loosen as seats are taken, so one list for the whole process leaves options out.

**A fixed algorithm, not an AI model.** The same inputs give the same list.

**The price.** We wanted it affordable without losing money, but not so cheap that people doubted its quality. This was our hardest decision.

## Result

The product is live. Predictors, the college directory and the state explorer are free. People pay with credits only for building a choice list.
