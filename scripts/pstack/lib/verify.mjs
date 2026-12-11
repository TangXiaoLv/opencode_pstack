#!/usr/bin/env node
// Static verification for the OpenCode Pstack adapter.
// Exit code 0 only when every FAIL check passes.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.argv[2] || process.cwd();
const VENDOR = path.join(ROOT, "vendor", "pstack-upstream");
const SKILLS = path.join(ROOT, ".opencode", "pstack", "skills");
const DOCS = path.join(ROOT, ".opencode", "pstack", "docs");
const AGENTS = path.join(ROOT, ".opencode", "agents");
const COMMANDS = path.join(ROOT, ".opencode", "commands");
const CONFIG = path.join(ROOT, ".opencode", "opencode.jsonc");
const ADAPTER = path.join(ROOT, "adapter", "pstack-opencode");
const MANIFEST = path.join(ADAPTER, "manifest.json");

const results = [];
function pass(id, detail) { results.push({ id, ok: true, detail }); }
function fail(id, detail) { results.push({ id, ok: false, detail }); }
function warn(id, detail) { results.push({ id, ok: true, warn: true, detail }); }
function check(id, condition, detail, warnOnly = false) {
  if (condition) pass(id, detail);
  else if (warnOnly) warn(id, detail);
  else fail(id, detail);
}

function read(p) { return fs.readFileSync(p, "utf8"); }
function exists(p) { return fs.existsSync(p); }
function readJson(p, fallback = null) { try { return JSON.parse(read(p)); } catch { return fallback; } }
function dirs(p) {
  if (!exists(p)) return [];
  return fs.readdirSync(p, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}
function files(p) {
  if (!exists(p)) return [];
  const out = [];
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const q = path.join(p, e.name);
    if (e.isDirectory()) out.push(...files(q));
    else if (e.isFile()) out.push(q);
  }
  return out.sort();
}
function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  return m ? { raw: m[1], body: text.slice(m[0].length), end: m[0].length } : { raw: "", body: text, end: 0 };
}
function yamlScalar(raw, key) {
  const line = raw.split(/\r?\n/).find((l) => new RegExp(`^${key}:\\s*`).test(l));
  if (!line) return "";
  let v = line.replace(new RegExp(`^${key}:\\s*`), "").trim();
  if (v.startsWith('"') && v.endsWith('"')) { try { v = JSON.parse(v); } catch { /* raw */ } }
  else if (v.startsWith("'") && v.endsWith("'")) v = v.slice(1, -1).replace(/''/g, "'");
  return v.trim();
}
function stripJsonc(text) {
  let out = "", inString = false, quote = "", i = 0;
  while (i < text.length) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === "\\") { out += text[i + 1] ?? ""; i += 2; continue; }
      if (c === quote) inString = false;
      i++; continue;
    }
    if (c === '"' || c === "'") { inString = true; quote = c; out += c; i++; continue; }
    if (c === "/" && text[i + 1] === "/") { while (i < text.length && text[i] !== "\n") i++; continue; }
    if (c === "/" && text[i + 1] === "*") { i += 2; while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++; i += 2; continue; }
    out += c; i++;
  }
  return out.replace(/,\s*([}\]])/g, "$1");
}
function parseJsonc(text) { return JSON.parse(stripJsonc(text)); }

const sync = readJson(path.join(VENDOR, ".sync.json"), null);
const manifest = readJson(MANIFEST, null);

// ---------- upstream ----------
check("upstream.snapshot", !!sync, "vendor/pstack-upstream/.sync.json present");
if (sync) {
  check("upstream.commit", /^[0-9a-f]{40}$/.test(sync.commit || ""), `commit ${sync.commit || "(missing)"}`);
  check("upstream.skills-count", sync.skills === 60, `recorded ${sync.skills} skills`);
  check("upstream.playbooks-count", sync.playbooks === 22, `recorded ${sync.playbooks} playbooks`);
  check("upstream.url", sync.upstream_url === "https://github.com/cursor/plugins.git", sync.upstream_url);
}

// ---------- skills ----------
const vendorSkillDirs = dirs(path.join(VENDOR, "skills")).filter((d) => exists(path.join(VENDOR, "skills", d, "SKILL.md")));
const genSkillDirs = dirs(SKILLS).filter((d) => exists(path.join(SKILLS, d, "SKILL.md")));
check("skills.count", vendorSkillDirs.length === genSkillDirs.length && genSkillDirs.length === 60,
  `vendor ${vendorSkillDirs.length}, generated ${genSkillDirs.length}`);
check("skills.ids-match", vendorSkillDirs.join("\n") === genSkillDirs.join("\n"), "generated IDs match upstream directories");

let badFrontmatter = [];
for (const id of genSkillDirs) {
  const fm = frontmatter(read(path.join(SKILLS, id, "SKILL.md")));
  if (!yamlScalar(fm.raw, "name") || !yamlScalar(fm.raw, "description")) badFrontmatter.push(id);
}
check("skills.frontmatter", badFrontmatter.length === 0, badFrontmatter.length ? `missing name/description: ${badFrontmatter.join(", ")}` : "every SKILL.md has name and description");

const principles = genSkillDirs.filter((d) => d.startsWith("principle-"));
const vendorPrinciples = vendorSkillDirs.filter((d) => d.startsWith("principle-"));
check("skills.principles", principles.length === vendorPrinciples.length, `${principles.length} principle skills (upstream ${vendorPrinciples.length})`);

const playbooks = exists(path.join(SKILLS, "poteto-mode", "playbooks"))
  ? fs.readdirSync(path.join(SKILLS, "poteto-mode", "playbooks")).filter((f) => f.endsWith(".md")).sort()
  : [];
check("playbooks.count", playbooks.length === 22, `${playbooks.length} playbooks`);
const playbookText = read(path.join(SKILLS, "poteto-mode", "SKILL.md"));
const playbookLine = playbookText.split(/\r?\n/).find((l) => l.includes("Investigation, Bug fix"));
const listedSlugs = playbookLine
  ? playbookLine.split(",").map((s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
  : [];
const missingPlaybookRefs = playbooks.filter((f) => !listedSlugs.includes(f.replace(/\.md$/, "")));
check("playbooks.listed", missingPlaybookRefs.length === 0, missingPlaybookRefs.length ? `not named in poteto-mode: ${missingPlaybookRefs.join(", ")}` : "all playbooks are named in poteto-mode");

// Principles named in poteto-mode map to principle-* dirs.
const missingPrinciples = [];
for (const line of playbookText.split(/\r?\n/)) {
  if (!/^- \*\*/.test(line)) continue;
  const explicit = line.match(/principle-[a-z0-9-]+/);
  const bold = line.match(/^- \*\*(.+?)\*\*/);
  if (!bold) continue;
  const slug = explicit
    ? explicit[0]
    : "principle-" + bold[1].toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!genSkillDirs.includes(slug)) missingPrinciples.push(`${bold[1]} -> ${slug}`);
}
check("principles.linked", missingPrinciples.length === 0, missingPrinciples.length ? `missing: ${missingPrinciples.join(", ")}` : "every named principle has a leaf skill");

// ---------- relative links ----------
function markdownLinks(file) {
  const text = read(file);
  const out = [];
  const re = /\]\(([^)\n]+)\)/g;
  let m;
  while ((m = re.exec(text))) {
    let target = m[1].trim();
    if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
    target = target.split(/\s+["']/)[0];
    if (!target || target.startsWith("#")) continue;
    if (/^(https?:|mailto:|skill:|data:)/i.test(target)) continue;
    if (target.startsWith("/")) continue;
    target = target.split("#")[0];
    try { target = decodeURIComponent(target); } catch { /* keep */ }
    out.push(target);
  }
  return out;
}
function brokenLinks(root, baseFor) {
  const broken = [];
  for (const f of files(root).filter((p) => p.endsWith(".md"))) {
    for (const target of markdownLinks(f)) {
      const resolved = path.resolve(path.dirname(f), target);
      if (!exists(resolved)) broken.push(`${path.relative(root, f)} -> ${target}`);
    }
  }
  return broken;
}
const vendorBroken = new Set(brokenLinks(path.join(VENDOR, "skills")));
const skillBroken = brokenLinks(SKILLS).filter((b) => !vendorBroken.has(b));
const docsBroken = brokenLinks(DOCS);
check("links.skills", skillBroken.length === 0, skillBroken.length ? `new broken links: ${skillBroken.slice(0, 8).join("; ")}` : "no new broken relative links");
check("links.docs", docsBroken.length === 0, docsBroken.length ? `broken docs links: ${docsBroken.slice(0, 6).join("; ")}` : "docs links resolve");

// ---------- Cursor leftovers ----------
const hardTokens = [
  "~/.cursor", "subagent_type", "run_in_background", "agent-transcripts",
  "claude-opus", "claude-fable", "gemini-", "grok-", "/loop", "api2.cursor.sh",
  "SendToUser", "update_state", "AskQuestion", "create-skill",
];
const allowed = {
  "poteto-help/SKILL.md": ["cursor-team-kit"],
  "make-bot-ui/SKILL.md": ["Cursor"],
};
const leftovers = [];
for (const f of files(SKILLS).filter((p) => p.endsWith(".md"))) {
  const rel = path.relative(SKILLS, f);
  const text = read(f);
  for (const token of hardTokens) {
    if (text.includes(token)) leftovers.push(`${rel}: ${token}`);
  }
}
check("cursor.leftovers", leftovers.length === 0, leftovers.length ? leftovers.slice(0, 10).join("; ") : "no Cursor runtime tokens in generated skills");

// ---------- agents ----------
const agentFiles = exists(AGENTS) ? fs.readdirSync(AGENTS).filter((f) => f.endsWith(".md")).sort() : [];
const agentIds = agentFiles.map((f) => f.replace(/\.md$/, ""));
const agentMeta = new Map();
for (const f of agentFiles) {
  const id = f.replace(/\.md$/, "");
  const fm = frontmatter(read(path.join(AGENTS, f)));
  agentMeta.set(id, { raw: fm.raw, body: fm.body });
}
check("agents.count", agentIds.length === 10, `${agentIds.length} agents`);
check("agents.runner", agentMeta.get("poteto-runner") && yamlScalar(agentMeta.get("poteto-runner").raw, "mode") === "primary", "poteto-runner is primary");
let badSubagentMode = [];
for (const id of agentIds) {
  const mode = yamlScalar(agentMeta.get(id).raw, "mode");
  if (id !== "poteto-runner" && mode !== "subagent") badSubagentMode.push(`${id}:${mode}`);
  if (!yamlScalar(agentMeta.get(id).raw, "description")) badSubagentMode.push(`${id}:no-description`);
}
check("agents.modes", badSubagentMode.length === 0, badSubagentMode.length ? badSubagentMode.join(", ") : "all delegates are subagents with descriptions");

const runnerRaw = agentMeta.get("poteto-runner")?.raw || "";
const allowedChildren = [...runnerRaw.matchAll(/resource:\s*"([^"]+)"\s*\n\s*effect:\s*allow/g)].map((m) => m[1]);
const expectedChildren = ["poteto-agent", "poteto-seat-1", "poteto-seat-2", "poteto-seat-3", "poteto-review-seat-1", "poteto-review-seat-2", "poteto-review-seat-3", "poteto-readonly", "comment-sicko"];
const missingChildren = expectedChildren.filter((c) => !allowedChildren.includes(c));
check("agents.runner-allows", missingChildren.length === 0 && runnerRaw.includes('resource: "*"'), missingChildren.length ? `missing allow: ${missingChildren.join(", ")}` : "runner allows only the declared delegates");

let missingDeny = [];
for (const id of agentIds) {
  if (id === "poteto-runner") continue;
  if (!/action:\s*"subagent"[\s\S]{0,80}effect:\s*deny/.test(agentMeta.get(id).raw)) missingDeny.push(id);
}
check("agents.no-nesting", missingDeny.length === 0, missingDeny.length ? `missing subagent deny: ${missingDeny.join(", ")}` : "every delegate denies nested subagents");

const readOnly = ["poteto-review-seat-1", "poteto-review-seat-2", "poteto-review-seat-3", "poteto-readonly", "comment-sicko"];
const missingEditDeny = readOnly.filter((id) => !/action:\s*"edit"[\s\S]{0,60}effect:\s*deny/.test(agentMeta.get(id)?.raw || ""));
check("agents.readonly", missingEditDeny.length === 0, missingEditDeny.length ? `missing edit deny: ${missingEditDeny.join(", ")}` : "review agents deny edit");

// ---------- commands ----------
const commandFiles = exists(COMMANDS) ? fs.readdirSync(COMMANDS).filter((f) => f.endsWith(".md")).sort() : [];
const commandIds = commandFiles.map((f) => f.replace(/\.md$/, ""));
const requiredCommands = ["poteto-mode", "poteto-help", "setup-pstack", "architect", "arena", "swarm", "interrogate", "how", "why", "teach", "tdd", "reflect", "correct", "no-prose", "sharpen", "in-your-own-words"];
const missingCommands = requiredCommands.filter((c) => !commandIds.includes(c));
check("commands.required", missingCommands.length === 0, missingCommands.length ? `missing: ${missingCommands.join(", ")}` : `${requiredCommands.length} required commands present`);

const badCommands = [];
for (const f of commandFiles) {
  const id = f.replace(/\.md$/, "");
  const text = read(path.join(COMMANDS, f));
  const fm = frontmatter(text);
  const agent = yamlScalar(fm.raw, "agent");
  if (agent && !agentIds.includes(agent)) badCommands.push(`${id}: agent ${agent} missing`);
  const skill = text.match(/Skill with ID `([^`]+)`/);
  if (!skill) badCommands.push(`${id}: no skill load instruction`);
  else if (!genSkillDirs.includes(skill[1])) badCommands.push(`${id}: skill ${skill[1]} missing`);
  if (id.startsWith("principle-")) badCommands.push(`${id}: principle commands are internal`);
}
check("commands.targets", badCommands.length === 0, badCommands.length ? badCommands.slice(0, 8).join("; ") : "every command targets a real agent and skill");

// ---------- config ----------
let config = null;
try { config = parseJsonc(read(CONFIG)); } catch (e) { /* handled below */ }
check("config.parse", !!config, CONFIG + " parses as JSONC");
if (config) {
  check("config.skills", Array.isArray(config.skills) && config.skills.includes(".opencode/pstack/skills"), `skills: ${JSON.stringify(config.skills || [])}`);
  check("config.todo", config?.experimental?.todo === true, "experimental.todo is true", true);
}

// ---------- manifest ----------
check("manifest.present", !!manifest, "adapter/pstack-opencode/manifest.json present");
if (manifest) {
  check("manifest.commit", manifest.upstream?.commit === sync?.commit, `manifest commit ${manifest.upstream?.commit || "(missing)"}`);
  check("manifest.skill-count", manifest.counts?.skill_ids === genSkillDirs.length, `manifest ${manifest.counts?.skill_ids}, generated ${genSkillDirs.length}`);
  check("manifest.patch-count", manifest.counts?.patches === fs.readdirSync(path.join(ADAPTER, "patches")).filter((f) => f.endsWith(".patch")).length, `manifest ${manifest.counts?.patches} patches`);
  const hashMismatch = (manifest.skills || []).filter((s) => {
    const p = path.join(SKILLS, s.id, "SKILL.md");
    if (!exists(p)) return true;
    return crypto.createHash("sha256").update(read(p)).digest("hex") !== s.generated_sha256;
  });
  check("manifest.skills", (manifest.skills || []).length === genSkillDirs.length && hashMismatch.length === 0,
    hashMismatch.length ? `hash mismatch: ${hashMismatch.map((s) => s.id).slice(0, 6).join(", ")}` : `manifest lists ${(manifest.skills || []).length} skills with matching hashes`);
}

// ---------- report ----------
const failed = results.filter((r) => !r.ok);
const warned = results.filter((r) => r.warn);
for (const r of results) {
  const tag = r.ok ? (r.warn ? "WARN" : "PASS") : "FAIL";
  console.log(`${tag}  ${r.id}: ${r.detail}`);
}
console.log("");
console.log(`${results.length - failed.length - warned.length} passed, ${warned.length} warned, ${failed.length} failed`);
if (failed.length) process.exit(1);
