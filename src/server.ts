#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { loadRubric } from "./tools/rubric.js";
import {
  createBrief,
  getBrief,
  addFinding,
  markReady,
  listBriefs,
  briefToMarkdown,
} from "./storage/brief-store.js";

const server = new McpServer({
  name: "company-research-agent",
  version: "0.1.0",
});

server.tool(
  "get_research_rubric",
  "Return the structured AI-PM-lens rubric that defines what a complete company brief looks like. Call this first to know which sections and fields to fill in.",
  {},
  async () => {
    const rubric = loadRubric();
    return {
      content: [{ type: "text", text: JSON.stringify(rubric, null, 2) }],
    };
  },
);

server.tool(
  "start_brief",
  "Create a new empty brief for a company. Returns the brief ID used in subsequent calls.",
  {
    company: z.string().describe("Company name, e.g. 'Decagon' or 'Harvey'"),
  },
  async ({ company }) => {
    const brief = createBrief(company);
    return {
      content: [
        {
          type: "text",
          text: `Created brief ${brief.id} for ${brief.company}. Use add_finding to populate sections, then export_brief when done.`,
        },
      ],
    };
  },
);

server.tool(
  "add_finding",
  "Append a single sourced finding to a brief. Every finding must cite a source — this is the integrity guarantee of the brief.",
  {
    brief_id: z.string().describe("Brief ID from start_brief or list_briefs"),
    section: z.string().describe("Rubric section id (e.g. 'identity', 'funding', 'strategy', 'pm_lens')"),
    field: z.string().describe("Field key within the section (e.g. 'valuation', 'founders', 'structural_risks')"),
    value: z.union([z.string(), z.array(z.string())]).describe("The finding value — string or array of strings"),
    source: z.string().describe("Source URL or citation (e.g. 'TechCrunch 2026-01-28' or 'https://...'). Never leave blank."),
    note: z.string().optional().describe("Optional note, e.g. 'approximate' or 'conflicting reports'"),
  },
  async ({ brief_id, section, field, value, source, note }) => {
    const brief = addFinding(brief_id, { section, field, value, source, note });
    return {
      content: [
        {
          type: "text",
          text: `Added ${section}.${field} to ${brief.id}. Brief now has ${brief.findings.length} findings.`,
        },
      ],
    };
  },
);

server.tool(
  "get_brief",
  "Retrieve the current JSON state of a brief — all findings, status, metadata.",
  {
    brief_id: z.string().describe("Brief ID"),
  },
  async ({ brief_id }) => {
    const brief = getBrief(brief_id);
    if (!brief) {
      return {
        content: [{ type: "text", text: `No brief found with id ${brief_id}` }],
        isError: true,
      };
    }
    return { content: [{ type: "text", text: JSON.stringify(brief, null, 2) }] };
  },
);

server.tool(
  "export_brief",
  "Render a brief as publishable markdown following the wiki company-profile format. Also marks the brief as 'ready' so downstream tooling can treat it as final.",
  {
    brief_id: z.string().describe("Brief ID"),
  },
  async ({ brief_id }) => {
    const brief = getBrief(brief_id);
    if (!brief) {
      return {
        content: [{ type: "text", text: `No brief found with id ${brief_id}` }],
        isError: true,
      };
    }
    const rubric = loadRubric();
    markReady(brief_id);
    const markdown = briefToMarkdown(brief, rubric);
    return { content: [{ type: "text", text: markdown }] };
  },
);

server.tool(
  "list_briefs",
  "List all briefs stored locally — useful for resuming research across sessions.",
  {},
  async () => {
    const briefs = listBriefs();
    if (briefs.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: "No briefs yet. Start one with `start_brief`.",
          },
        ],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: briefs
            .map((b) => `- ${b.id} · ${b.company} · ${b.status} · updated ${b.updated_at}`)
            .join("\n"),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
