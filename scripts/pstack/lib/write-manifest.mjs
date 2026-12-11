#!/usr/bin/env node
// Write adapter/pstack-opencode/manifest.json from the vendor snapshot and
// the generated OpenCode artifacts.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.argv[2] || process.cwd();
const ADAPTER = path.join(ROOT, "adapter", "pstack-opencode");
const VENDOR = path.join(ROOT, "vendor", "pstack-upstream");
const OPENCODE = path.join(ROOT, ".opencode");
const SKILLS = path.join(OPENCODE, "pstack", "skills");
const DOCS = path.join(OPENCODE, "pstack", "docs");
const AGENTS = path.join(OPENCODE, "agents");
const COMMANDS = path.join(OPENCODE, "commands");

function readJson(p, fallback = null) {
  try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return fallback; }
}
function sha256(p) {
  return crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}
function walk(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p, base));
    else if (entry.isFile()) out.push(path.relative(base, p));
  }
  return out;
}

const sync = readJson(path.join(VENDOR, ".sync.json"), {});
const adapter = readJson(path.join(ADAPTER, "adapter.json"), {});

const vendorSkillDirs = fs.existsSync(path.join(VENDOR, "skills"))
  ? fs.readdirSync(path.join(VENDOR, "skills"), { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(VENDOR, "skills", e.name, "SKILL.md")))
      .map((e) => e.name)
      .sort()
  : [];

const skills = vendorSkillDirs.map((id) => {
  const src = path.join(VENDOR, "skills", id, "SKILL.md");
  const gen = path.join(SKILLS, id, "SKILL.md");
  return {
    id,
    skill_sha256: sha256(src),
    generated_sha256: fs.existsSync(gen) ? sha256(gen) : null,
    generated: fs.existsSync(gen),
  };
});

const patches = fs.existsSync(path.join(ADAPTER, "patches"))
  ? fs.readdirSync(path.join(ADAPTER, "patches"))
      .filter((f) => f.endsWith(".patch"))
      .sort()
      .map((f) => ({
        file: `patches/${f}`,
        sha256: sha256(path.join(ADAPTER, "patches", f)),
      }))
  : [];

const manifest = {
  adapter: adapter.adapter || "pstack-opencode",
  adapter_version: adapter.version || "1.0.0",
  generated_at: new Date().toISOString(),
  upstream: {
    url: sync.upstream_url || "https://github.com/cursor/plugins.git",
    ref: sync.ref || "main",
    commit: sync.commit || null,
    synced_at: sync.synced_at || null,
    files: sync.files ?? null,
    skills: sync.skills ?? null,
    playbooks: sync.playbooks ?? null,
  },
  counts: {
    vendor_files: walk(VENDOR).length,
    skill_ids: vendorSkillDirs.length,
    generated_skill_files: walk(SKILLS).length,
    generated_docs_files: walk(DOCS).length,
    playbooks: fs.existsSync(path.join(SKILLS, "poteto-mode", "playbooks"))
      ? fs.readdirSync(path.join(SKILLS, "poteto-mode", "playbooks")).filter((f) => f.endsWith(".md")).length
      : 0,
    patches: patches.length,
    agents: fs.existsSync(AGENTS) ? fs.readdirSync(AGENTS).filter((f) => f.endsWith(".md")).length : 0,
    commands: fs.existsSync(COMMANDS) ? fs.readdirSync(COMMANDS).filter((f) => f.endsWith(".md")).length : 0,
  },
  skills,
  patches,
  agents: fs.existsSync(AGENTS)
    ? fs.readdirSync(AGENTS).filter((f) => f.endsWith(".md")).sort().map((f) => f.replace(/\.md$/, ""))
    : [],
  commands: fs.existsSync(COMMANDS)
    ? fs.readdirSync(COMMANDS).filter((f) => f.endsWith(".md")).sort().map((f) => f.replace(/\.md$/, ""))
    : [],
  mappings: fs.existsSync(path.join(ADAPTER, "mappings"))
    ? fs.readdirSync(path.join(ADAPTER, "mappings")).filter((f) => f.endsWith(".md")).sort()
    : [],
  config: ".opencode/opencode.jsonc",
  generated: {
    skills: ".opencode/pstack/skills",
    docs: ".opencode/pstack/docs",
    agents: ".opencode/agents",
    commands: ".opencode/commands",
  },
  not_migrated: [
    "Cursor Automations and the Benny automation pack (cursor-only)",
    "Cursor Bugbot (no bundled equivalent; PR review threads still triaged)",
    "Cursor Custom Modes (use the poteto-runner agent for the session)",
    "Cursor /loop (bounded in-session iteration only)",
    "Cursor cloud agents (use local git worktrees)",
    "cursor-team-kit deslop/control-ui/control-cli (external, optional)",
  ],
};

fs.mkdirSync(ADAPTER, { recursive: true });
fs.writeFileSync(path.join(ADAPTER, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`manifest: ${manifest.counts.skill_ids} skills, ${manifest.counts.patches} patches, ${manifest.counts.agents} agents, ${manifest.counts.commands} commands`);
