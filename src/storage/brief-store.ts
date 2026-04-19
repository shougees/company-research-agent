import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export type Finding = {
  section: string;
  field: string;
  value: unknown;
  source: string;
  note?: string;
  added_at: string;
};

export type Brief = {
  id: string;
  company: string;
  rubric: string;
  status: "draft" | "ready";
  findings: Finding[];
  created_at: string;
  updated_at: string;
};

const STORAGE_ROOT = join(homedir(), ".company-research-agent", "briefs");

function ensureDir(): void {
  if (!existsSync(STORAGE_ROOT)) mkdirSync(STORAGE_ROOT, { recursive: true });
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function briefPath(id: string): string {
  return join(STORAGE_ROOT, `${id}.json`);
}

export function createBrief(company: string, rubric = "ai-pm-lens"): Brief {
  ensureDir();
  const id = slugify(company);
  const now = new Date().toISOString();
  const brief: Brief = {
    id,
    company,
    rubric,
    status: "draft",
    findings: [],
    created_at: now,
    updated_at: now,
  };
  writeFileSync(briefPath(id), JSON.stringify(brief, null, 2));
  return brief;
}

export function getBrief(id: string): Brief | null {
  ensureDir();
  const path = briefPath(id);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf-8")) as Brief;
}

export function addFinding(
  id: string,
  finding: Omit<Finding, "added_at">,
): Brief {
  const brief = getBrief(id);
  if (!brief) throw new Error(`Brief not found: ${id}`);
  brief.findings.push({ ...finding, added_at: new Date().toISOString() });
  brief.updated_at = new Date().toISOString();
  writeFileSync(briefPath(id), JSON.stringify(brief, null, 2));
  return brief;
}

export function markReady(id: string): Brief {
  const brief = getBrief(id);
  if (!brief) throw new Error(`Brief not found: ${id}`);
  brief.status = "ready";
  brief.updated_at = new Date().toISOString();
  writeFileSync(briefPath(id), JSON.stringify(brief, null, 2));
  return brief;
}

export function listBriefs(): Array<{ id: string; company: string; status: string; updated_at: string }> {
  ensureDir();
  return readdirSync(STORAGE_ROOT)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const brief = JSON.parse(readFileSync(join(STORAGE_ROOT, f), "utf-8")) as Brief;
      return {
        id: brief.id,
        company: brief.company,
        status: brief.status,
        updated_at: brief.updated_at,
      };
    })
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export function briefToMarkdown(brief: Brief, rubric: { sections: Array<{ id: string; label: string; fields: Array<{ key: string; description?: string }> }> }): string {
  const bySection = new Map<string, Finding[]>();
  for (const f of brief.findings) {
    if (!bySection.has(f.section)) bySection.set(f.section, []);
    bySection.get(f.section)!.push(f);
  }

  const lines: string[] = [];
  lines.push(`# ${brief.company}`);
  lines.push(`*Brief generated ${brief.updated_at.slice(0, 10)} · status: ${brief.status}*`);
  lines.push("");

  for (const section of rubric.sections) {
    const findings = bySection.get(section.id) ?? [];
    if (findings.length === 0) continue;

    lines.push(`## ${section.label}`);
    for (const f of findings) {
      const valueStr = Array.isArray(f.value)
        ? `\n${f.value.map((v) => `  - ${v}`).join("\n")}`
        : String(f.value);
      lines.push(`- **${f.field}:** ${valueStr}`);
      lines.push(`  - *Source:* ${f.source}${f.note ? ` — ${f.note}` : ""}`);
    }
    lines.push("");
  }

  const missingSections = rubric.sections
    .filter((s) => !bySection.has(s.id))
    .map((s) => s.label);
  if (missingSections.length > 0) {
    lines.push("## Gaps");
    lines.push(`Sections with no findings: ${missingSections.join(", ")}.`);
    lines.push("");
  }

  return lines.join("\n");
}
