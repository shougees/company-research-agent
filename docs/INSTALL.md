# Install Guide

## Prerequisites

- Node.js 20 or newer. Check with `node --version`.
- An MCP-compatible client (Claude Code, Claude Desktop, Cursor, or any client implementing the MCP stdio transport).

## Build

```bash
git clone https://github.com/<your-username>/company-research-agent.git
cd company-research-agent
npm install
npm run build
```

`npm run build` compiles TypeScript to `dist/`. You'll point the MCP client at `dist/server.js`.

## Connect to Claude Code

Edit `~/.claude.json` (macOS/Linux) and add the server:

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

Restart Claude Code. Verify with:

```
/mcp
```

You should see `company-research-agent` in the list and its six tools registered.

## Install the skill

Claude Code discovers skills via `~/.claude/skills/`. Symlink the skill directory:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/research-company" ~/.claude/skills/research-company
```

Now `/research-company <company-name>` will invoke the skill.

## Connect to Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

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

Restart Claude Desktop. Tools should appear in the MCP menu.

## Connect to Cursor

Edit `~/.cursor/mcp.json`:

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

## Verify

Run the server manually to check it starts cleanly:

```bash
node dist/server.js
```

It should sit silently on stdio. Ctrl+C to exit. If it prints any errors, those are surfaced during the `npm run build` step — run `npm run typecheck` to find them.

## Where briefs are stored

`~/.company-research-agent/briefs/*.json` — one JSON file per brief, slugged by company name. Safe to commit elsewhere or ignore; the tool does not send them anywhere.

## Uninstall

```bash
rm -f ~/.claude/skills/research-company
# Edit ~/.claude.json to remove the mcpServers.company-research-agent entry
rm -rf /path/to/company-research-agent
# Optional: remove stored briefs
rm -rf ~/.company-research-agent
```
