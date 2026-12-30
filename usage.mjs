#!/usr/bin/env node
// Shows the limits of your plan in the Claude Code status line and in BayaFlock.
// MIT License. Copyright (c) 2026 BayaFlock. No packages to install. Needs Node.js 20.
//
// Claude Code gives these numbers to its status line program by itself. This file reads them there. It never sees
// your Claude sign-in and asks Claude for nothing. It sends five numbers and the model name, nothing else.
//
// Put this into ~/.claude/settings.json (also on Windows with forward slashes):
//   { "statusLine": { "type": "command", "command": "node ~/usage.mjs --url https://your-bayaflock-address" } }
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const pct = (v) => (typeof v === 'number' ? Math.round(v) : null);
export function read(d) {
  const w = (x) => (pct(x?.used_percentage) === null ? null : { pct: pct(x.used_percentage), reset: x.resets_at });
  return { model: d.model?.display_name ?? '', context: pct(d.context_window?.used_percentage), hours: w(d.rate_limits?.five_hour), week: w(d.rate_limits?.seven_day) };
}
export const line = (u) => [u.model, u.context !== null && `${u.context}% of context`, u.hours && `5 hours: ${u.hours.pct}%`, u.week && `week: ${u.week.pct}%`].filter(Boolean).join(' | ');
let d = {}; try { d = JSON.parse(readFileSync(0, 'utf8')); } catch { /* show an empty line */ }
const u = read(d); console.log(line(u) || 'BayaFlock');
try {
  const i = process.argv.indexOf('--url'), origin = new URL(process.argv[i + 1]).origin, mark = join(tmpdir(), 'bayaflock-usage');
  let key = process.env.BAYAFLOCK_KEY; if (!key) key = JSON.parse(readFileSync(join(homedir(), '.bayaflock'), 'utf8'))[origin];
  let last = 0; try { last = statSync(mark).mtimeMs; } catch { /* first time */ }
  if (i > 0 && key && (origin.startsWith('https:') || origin.startsWith('http://localhost')) && Date.now() - last > 60_000) {
    writeFileSync(mark, '');
    await fetch(`${origin}/usage`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(2000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(u) });
  }
} catch { /* the status line must never break */ }
