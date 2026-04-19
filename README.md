# company-research-agent

An **MCP server + Claude Code skill** that turns Claude into a disciplined research analyst for AI-native companies. It produces structured, cited, PM-lens briefs — the kind you'd actually want before an interview or a competitive review.

**Why it exists.** In 2026, researching an AI-native company means reading 20 sources, reconciling 3 valuation figures that don't match, catching that a "current" hire has since been unhired, and separating rumor from press release. That's not a one-shot prompt problem — it's a structured workflow. This tool encodes the workflow as a rubric and a set of MCP tools so the brief comes out the same shape every time.

**Output example.** See [`examples/decagon.md`](examples/decagon.md).

---

## What you get

- **A research rubric.** Six sections (Identity, Funding, People, Product, Strategy, PM Lens, Recent). Every section has required fields. Briefs that skip sections get flagged.
- **An MCP server.** Six tools: `get_research_rubric`, `start_brief`, `add_finding`, `get_brief`, `export_brief`, `list_briefs`. Stdio transport — works with Claude Code, Claude Desktop, Cursor, any MCP client.
- **A Claude Code skill.** `/research-company` orchestrates the full loop: rubric → research passes → citations → markdown export.
- **Local persistence.** Briefs are JSON files at `~/.company-research-agent/briefs/`. Nothing leaves your machine.

## Principles

1. **Every finding has a source.** No exceptions. A brief without citations is a rumor.
2. **Flag uncertainty inline.** "Approximate," "conflicting reports," "stale info" — stated, not hidden.
3. **Primary sources > aggregators.** Press releases before TechCrunch; TechCrunch before Wikipedia.
4. **PM lens is a section, not a flavor.** Every brief closes with "what does PMing here actually look like."

## Architecture

```
┌───────────────────────────────────────────────────┐
│  Claude Code  (or any MCP client)                 │
│    └─ /research-company skill                     │
│         ↓ orchestrates                            │
└───────────────────────────────────────────────────┘
                  ↓ stdio / MCP
┌───────────────────────────────────────────────────┐
│  company-research-agent MCP server                │
│    ├─ get_research_rubric  → schema               │
│    ├─ start_brief          → create               │
│    ├─ add_finding          → append + cite        │
│    ├─ get_brief            → read                 │
│    ├─ export_brief         → render markdown      │
│    └─ list_briefs          → resume sessions      │
│                                                   │
│  Storage: ~/.company-research-agent/briefs/*.json │
└───────────────────────────────────────────────────┘
```

The MCP server deliberately does **not** fetch the web itself. The client (Claude Code) uses its native web tools for the actual research; the server owns **structure, storage, and export**. This keeps the server dependency-free, credential-free, and portable.

## Install

```bash
git clone https://github.com/<your-username>/company-research-agent.git
cd company-research-agent
npm install
npm run build
```

Add to `~/.claude.json` (or your MCP client's config):

```json
{
  "mcpServers": {
    "company-research-agent": {
      "command": "node",
      "args": ["/absolute/path/to/company-research-agent/dist/server.js"]
    }
  }
}
```

Install the skill for Claude Code:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/research-company" ~/.claude/skills/research-company
```

See [`docs/INSTALL.md`](docs/INSTALL.md) for full setup including Claude Desktop.

## Usage

In Claude Code:

```
/research-company Decagon
```

The skill will:
1. Load the rubric (so Claude knows what to fill in).
2. Start a new brief.
3. Research each section via web tools, citing every finding.
4. Export the completed brief as markdown.

You can resume:

```
list briefs
get brief decagon
```

## What this isn't

- **Not a scraper.** No Glassdoor / Crunchbase / LinkedIn API integration. Uses whatever web tools the MCP client has.
- **Not a database.** Flat JSON per brief. Scales fine for the ~100 briefs one person will ever maintain.
- **Not opinionated about models.** Works with any model the MCP client runs.

## Roadmap (maybe)

- `compare_briefs` tool — head-to-head on a shared set of fields.
- Alternative rubrics — vertical AI, AI infra, consumer AI each want different sections.
- Brief versioning — capture state at interview time for later reference.

## License

MIT. Do what you want with it.

## Credits

Built by [Shogo Okuda](https://github.com/<your-username>) as part of AI PM interview prep. Architecture inspired by Garry Tan's "thin harness, fat skills" thesis and Sierra's ADLC methodology — rubric-as-product rather than prompt-as-product.
