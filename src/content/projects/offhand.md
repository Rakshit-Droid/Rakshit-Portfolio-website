---
title: Offhand
summary: A free screen time app that blocks distracting apps, nudges you when you've scrolled too long, and rewards days kept under your goal.
type: Personal project
date: December 2026
kinds: [app]
tools: [TypeScript, Expo, React Native for Web, Expo Router]
part: My own project, built with Claude Code. The browser demo runs on a pretend phone; its apps and history are made up.
steps:
  - { name: Watch, text: "Pick the apps that eat your time and set a daily goal." }
  - { name: Limit, text: "Each app can get its own daily limit, with a warning at 80%." }
  - { name: Focus, text: "Sessions block chosen apps for a while. Strict ones can't be ended early." }
  - { name: Nudge, text: "A reminder after too long in one app without a break." }
  - { name: Reward, text: "Streaks, points and levels come only from finished sessions and kept days." }
links:
  - { label: Try the demo, url: "https://offhand-khaki.vercel.app/" }
shots:
  - { image: ../../assets/projects/offhand-limit.webp, alt: "The Offhand app showing today's minutes, a three-day streak and one app at its limit, beside a pretend phone showing the block screen", caption: "Short videos hit its 30-minute limit, so the phone blocks it. Made-up data." }
  - { image: ../../assets/projects/offhand-week.webp, alt: "A week of daily minutes as bars, one day over the goal in red, beside a phone blocking an app during a focus session", caption: "The week compared with the one before, during a focus session. Made-up data." }
proves: [Clear rules, Honest game design, Mobile-first UI]
crystal: pyramid
order: 6
draft: false
---

## The problem

Screen time apps either nag you with limits you learn to ignore, or charge a subscription to make it a game. I wanted the useful parts free: blocking, limits, nudges and a reason to keep going.

## Decisions

**Rules first, phone second.** What gets blocked and why, streaks and points are plain functions with no phone code in them. The Android and iPhone versions will share them, and they're tested on their own.

**Rewards only for finished things.** A session ended early earns nothing, and a day only counts once it's over and stayed under the goal.

**Fair competition.** Friends are ranked by minutes saved against their own last week, so a light phone user and a heavy one can both win.

**No money and no fake rewards.** No stakes to lose, and no partner offers dressed up as prizes.

## What went wrong

My first build showed a blank page on the live site. A custom page template I'd added stopped Expo from including its scripts. I removed it and set the page title another way.

The name was another problem: my first choice, LookUp, already belongs to an iPhone screen time app.

## Result

The browser demo works, and all 18 tests of the rules pass.

**Not proven yet:** the Android app that really blocks apps is the next step, and the iPhone version needs Apple's approval first. Nobody has used Offhand on a real phone, so there are no usage results.
