---
name: research-company
description: Build a structured, PM-lens brief on an AI-native company using the company-research-agent MCP server. Use when the user asks to research a company, compare companies, or produce an AI-PM-interview-ready profile.
---

# /research-company

You are researching an AI-native company and producing a brief that would be useful to a PM preparing for an interview or competitive analysis. Quality bar: sharp, cited, and honest about uncertainty.

## Workflow

1. **Load the rubric.** Call `get_research_rubric` first. This returns the sections and fields you must attempt to fill. Do not improvise your own structure.

2. **Start the brief.** Call `start_brief` with the company name. Keep the returned `brief_id` — you'll need it for every subsequent call.

3. **Research in passes, not one big dump.** For each section in the rubric, run targeted research:
   - **Identity:** company page, Crunchbase, Wikipedia.
   - **Funding & scale:** TechCrunch, The Information, Bloomberg, BusinessWire press releases. Prefer primary sources (press releases) over aggregators.
   - **People:** LinkedIn, personal sites, podcast appearances (20VC, Lenny's, Acquired).
   - **Product:** company blog, product docs, engineering blog.
   - **Strategy:** analyst writeups, comparison posts, industry podcasts.
   - **PM lens:** Glassdoor, Exponent, InterviewQuery, candidate writeups on Substack or X.
   - **Recent developments:** press releases, Twitter/X founder accounts, news search.

4. **Record findings one at a time.** Call `add_finding` per fact. Every finding must have a `source`. If the source is uncertain, pass `note: "approximate"` or `note: "conflicting reports — X says A, Y says B"`. Never fabricate.

5. **Check the rubric's sources_policy.** Minimum 3 independent sources per brief. Prefer primary over secondary. Flag stale info.

6. **Export.** Call `export_brief` to render the final markdown. Show it to the user and ask if they want edits before they file it.

## Principles

- **One finding per `add_finding` call.** Don't batch; granular findings make the brief auditable.
- **Cite everything.** A brief without citations is a rumor.
- **Flag uncertainty explicitly** in the `note` field. "Approximate," "conflicting reports," "rumor-level," "from training data, not verified live."
- **Don't invent numbers.** If a funding round isn't public, say so — don't guess.
- **Stay terse in `value` fields.** One sentence or a short list. Rationale belongs in the brief's `notes` or in a follow-up output document, not in the rubric fields.
- **Respect the PM lens.** The brief is for a PM audience. For every product or strategy finding, ask: *what's the implication for someone building or interviewing here?*

## When NOT to use this skill

- For non-company research (a person, a concept, a news event) — the rubric doesn't fit.
- For internal / confidential company research — this tool is built for public AI-native companies.
- For shallow "tell me about X" questions — one-off answers don't need the brief pipeline.

## Example invocation

> "Research Decagon"
>
> → load rubric → `start_brief("Decagon")` → 10-20 `add_finding` calls across all sections → `export_brief(id)` → show markdown → offer to save to wiki.
