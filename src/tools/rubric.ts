import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rubricPath = join(__dirname, "..", "rubric", "ai-pm-lens.json");

let cached: unknown = null;

export function loadRubric(): { sections: Array<{ id: string; label: string; fields: Array<{ key: string; type: string; required: boolean; description?: string }> }>; [key: string]: unknown } {
  if (cached) return cached as never;
  cached = JSON.parse(readFileSync(rubricPath, "utf-8"));
  return cached as never;
}
