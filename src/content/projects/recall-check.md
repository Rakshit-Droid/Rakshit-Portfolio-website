---
title: Recall Check
summary: Measures how many right answers a pgvector search quietly misses when results are filtered, and finds the cheapest setting that fixes it.
type: Personal project
date: December 2026
kinds: [ai]
tools: [TypeScript, PostgreSQL, pgvector, Transformers.js]
part: My own project, built with Claude Code. Tested on public data (Simple English Wikipedia and BEIR SciFact), embedded on my own PC.
steps:
  - { name: Sample, text: "Rows already in your table become the test questions." }
  - { name: Compare, text: "Each search runs twice: the fast way with your index, and an exact way that can't miss." }
  - { name: Filter, text: "It repeats this for filter values that keep half, a tenth, a hundredth and a thousandth of rows." }
  - { name: Fix, text: "It tries each setting and picks the fastest one that finds at least 95%." }
  - { name: Report, text: "It prints the exact lines to use, and never writes to your database." }
proves: [Measuring results, Databases, Honest testing]
crystal: prism
order: 7
draft: false
---

## The problem

Apps that answer questions from your own documents first search for the closest matching pieces of text. In PostgreSQL that search usually runs through pgvector's fast index, which only looks at about 40 candidates. When the search is filtered, say to one customer's documents, the filter is applied after those 40 are picked. For a small customer, most of them get thrown away, and nothing reports it.

## Decisions

**Compare with an exact answer.** Each search runs a second time with the index switched off. The share of the true closest matches that the fast search also found is the score.

**Fix the cheapest way.** It tries larger candidate pools, pgvector's newer step-by-step scans, and exact search, then picks the fastest one that reaches 95%. A more complicated setting only wins if it is clearly faster.

**Read-only.** Every query runs in a read-only transaction that is undone afterwards. A full run left the database's write counter unchanged.

**Practice and held-back questions.** I chose the settings using practice questions, saved them, then ran them once on questions kept aside.

## What went wrong

The first run on a real table gave wrong advice for the smallest filter. I had compared values as text, which stopped PostgreSQL from using its normal index on the filter column, so the exact search looked slow.

Hybrid search, which mixes in keyword matching, often helps in other people's tests. Here it didn't: PostgreSQL's built-in keyword ranking is weaker than the usual kind.

## Result

On 100,000 pieces of Wikipedia text and 200 held-back questions, default settings found 4.0% of the right answers when the filter kept 1% of rows, and 39.9% at 10%. The chosen settings reached 100% and 96.7%, at 1.2 and 4.6 ms a search. Every filter size passed 95%.

On SciFact (5,183 science abstracts, 150 held-back questions), searching whole abstracts found 75.0% of the right ones in the top five. Cutting them into smaller pieces made no clear difference and was slower.

**Not proven yet:** this is one PC, one embedding model and two datasets. The tool uses rows from your own table as questions, which are easier than real ones, so its scores run high. It only tunes the HNSW index type, and nobody else has run it on their data.
