# CLAUDE.md — company-research-agent

This is an **MCP server + Claude Code skill** for building structured, PM-lens briefs on AI-native companies. Built by Shogo as part of AI PM interview prep; intended to be a public artifact on GitHub.

---

## What it does
Turns research on an AI company into a disciplined, cited, repeatable pipeline. Six MCP tools (`get_research_rubric`, `start_brief`, `add_finding`, `get_brief`, `export_brief`, `list_briefs`) + a `/research-company` skill that orchestrates them. Output example: `examples/decagon.md`.

---

## Architecture (do not drift from this)

```
Claude Code (or any MCP client)
    └─ /research-company skill (markdown)
         ↓ orchestrates
MCP server (this repo, TypeScript, stdio transport)
    ├─ rubric lives in src/rubric/*.json (data, not code)
    ├─ storage is flat JSON at ~/.company-research-agent/briefs/
    └─ NO web fetching in the server — client does that natively
```

**Load-bearing principles:**
1. **Server doesn't fetch the web.** Keeps it dependency-free, credential-free, portable. Web fetching is the client's job.
2. **Every finding has a source.** Enforced in `add_finding` tool schema. A brief without citations is a rumor.
3. **Rubric is data, not code.** `ai-pm-lens.json` can be swapped for other verticals (healthcare AI, infra, etc.) without touching server code.
4. **Flat JSON storage.** No DB. Scales fine for the ~100 briefs one human maintains.
5. **Thin harness, fat rubric.** Server is small; the rubric + the skill markdown carry most of the value.

---

## Stack
- TypeScript, ES modules, Node 20+
- `@modelcontextprotocol/sdk` for MCP server
- `zod` for tool-input validation
- No other runtime deps

---

## Common tasks

### Build
```bash
npm install
npm run build       # compiles src/ → dist/
npm run typecheck   # validate without emitting
```

### Test the MCP server manually
```bash
node dist/server.js
# sits silently on stdio; Ctrl+C to exit
```

### Wire to Claude Code
Edit `~/.claude.json`, add:
```json
{"mcpServers":{"company-research-agent":{"command":"node","args":["<absolute-path>/dist/server.js"]}}}
```
Restart Claude Code. Verify with `/mcp`.

### Install the skill
```bash
ln -s "$(pwd)/skills/research-company" ~/.claude/skills/research-company
```

### Reset local state during dev
```bash
rm -rf ~/.company-research-agent/briefs/
```

---

## What NOT to do

- **Don't add web scraping to the server.** Keep it pure structure + storage + export. If a user wants scraping, they can write a separate MCP server.
- **Don't add API keys or credentials.** The server must run with zero configuration.
- **Don't add a database.** Flat JSON is the design. Changing this means breaking simplicity for no user benefit.
- **Don't invent fields in the rubric at runtime.** If the rubric needs more fields, edit `src/rubric/ai-pm-lens.json` — don't hack them into tools.
- **Don't commit `briefs/`** or anything in `.claude/settings.local.json`. `.gitignore` handles this; don't fight it.

---

## Credential hygiene

Before any `git push` to a public remote:
1. `gitleaks detect` in the repo root. No findings should show.
2. Verify `.gitignore` covers `.env*`, `*.key`, `secrets.json`, `briefs/`.
3. GitHub push protection is on by default; don't disable it.

This repo is **designed to have no secrets.** If you ever find yourself wanting to add one, that's a sign the design has drifted.

---

## Extending

**Adding a rubric** (e.g., for AI infra companies): copy `src/rubric/ai-pm-lens.json`, rename, edit sections. Update `src/tools/rubric.ts` to accept a rubric name parameter and load accordingly. Update the `start_brief` tool to take an optional `rubric` arg.

**Adding a tool** (e.g., `compare_briefs`): register in `src/server.ts` with a `server.tool()` call. Input schema via zod. Implementation can live in `src/tools/` or `src/storage/` depending on whether it's data-shaped or storage-shaped.

**Adding a skill**: `skills/<name>/SKILL.md` with frontmatter (`name`, `description`). Link into `~/.claude/skills/` via symlink.

---

## Public-repo hygiene

Before adding this repo to a GitHub profile:
- README should read well to a recruiter (it does — keep it tight if you edit).
- Examples directory should have at least one full brief. Decagon is the seed; adding Sierra + Anthropic would strengthen the demo.
- Commit history should tell a story, not look like a brain dump. Squash exploratory work before push.

---

## Related context (external)
The design rationale for this tool is documented in the author's research wiki at `~/Documents/research/ai_pm/`. Specifically:
- `concepts/agent-harness.md` — why thin harness / fat rubric
- `concepts/resolvers.md` — why rubric-as-routing-table
- `summaries/2026-04-18_sierra-adlc.md` — Sierra's methodology, an inspiration for the rubric-as-product framing
- `outputs/2026-04-18_ai-system-design-deck.md` — the broader design-space view

That wiki is private; this repo is the public extraction.
