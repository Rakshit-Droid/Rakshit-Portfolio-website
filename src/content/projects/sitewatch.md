---
title: Sitewatch
summary: Checks my websites every five minutes, finds what breaks and publishes the history.
type: Personal project
date: December 2026
kinds: [automation, api, app]
tools: [TypeScript, Cloudflare Workers, SQLite]
part: My own project, built with Claude Code. It watches my real websites.
steps:
  - { name: Open, text: "Every five minutes, each site is opened and checked for the right content." }
  - { name: Recheck, text: "A failure is tried again a minute later before it counts." }
  - { name: Record, text: "The result, the incident and the alert are saved together or not at all." }
  - { name: Alert, text: "One message when a site goes down and one when it comes back." }
  - { name: Show, text: "A public page shows response times, incidents and 90 days of history." }
links:
  - { label: Open Sitewatch, url: "https://sitewatch.rakshit-raj.workers.dev/" }
shots:
  - { image: ../../assets/projects/sitewatch-radar.webp, alt: "Dark radar with a sweeping beam and two glowing points for the portfolio and the chit fund demo, under the words Both sites are working", caption: "The live radar on its first day. Every point is a real check." }
  - { image: ../../assets/projects/sitewatch-history.webp, alt: "Daily history, share of checks passed and response times for both sites, with no incidents", caption: "History builds up below the radar, one bar a day." }
proves: [Scheduled jobs, Handling failures, Honest reporting]
crystal: orb
order: 4
draft: false
---

## The problem

A site can break without anyone telling you, and a page that opens can still be the wrong page. I wanted to know when mine fail, without false alarms.

## Decisions

**Check the content, not just the answer.** A broken page can still report that all is well, so each check looks for text that should be there.

**Suspect itself first.** If every site fails at once, it checks whether anything else answers. If not, it records a gap instead of an outage.

**Never show old results as good news.** If the checks stop, the page says so.

**Don't send the same alert twice.** A refused message is tried again. One with no answer isn't, because it may have arrived.

## What went wrong

The free hosting plan allows 10 milliseconds of processing per run. The first live version used 11 to 14. I gave each site its own minute and made the link checks smaller, which brought site checks down to about 5 to 8.

## Result

All 20 automated tests pass, including outages, brief recoveries, lost alerts and a site broken on purpose. It went live on 3 December 2026, and the page always shows how many checks its numbers cover.

**Not proven yet:** Discord alerts are tested in code but not switched on. It checks from one network, and an outage shorter than five minutes can be missed.
