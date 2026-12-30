#!/usr/bin/env node
// BayaFlock map: a small map of your code, so AI agents read less and invent less.
// MIT License. Copyright (c) 2026 BayaFlock. No packages to install. Needs Node.js 20 and Git.
//
//   node map.mjs                     what is in this project
//   node map.mjs find order          where is it? says so when it does not exist
//   node map.mjs uses src/pay.ts     which files use this one
//   node map.mjs push --project ID   send the map to your BayaFlock project
//
// The map holds file paths, line counts and names of functions. Your code stays on this computer.
import { execFileSync } from 'node:child_process';
import { chmodSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, posix } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';

const secret = /(^|\/)(\.env[^/]*|\.dev\.vars[^/]*|id_(rsa|ed25519)[^/]*|[^/]*\.(pem|key|p12|pfx|jks|keystore)|\.npmrc|\.netrc|credentials[^/]*|secrets?\.[^/]*)$/i;
const skip = /(^|\/)(node_modules|vendor|dist|build|\.next|coverage)\/|\.min\.\w+$|(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/;
const word = '([\\p{L}_$][\\p{L}\\p{N}_$]*)', re = (s) => new RegExp(s, 'u');
const js = [re(`^\\s*(?:export\\s+)?(?:default\\s+)?(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?(?:function\\s*\\*?|class|interface|type|enum)\\s+${word}`), re(`^\\s*export\\s+(?:const|let|var)\\s+${word}`), re(`^\\s*(?:const|let|var)\\s+${word}\\s*=\\s*(?:async\\s*)?(?:function\\b|\\([^)]*\\)\\s*(?::[^=]+)?=>|[\\w$]+\\s*=>)`)];
const kinds = [
  [/\.([cm]?[jt]sx?|vue|svelte|astro)$/, js], [/\.py$/, [re(`^\\s*(?:async\\s+)?(?:def|class)\\s+${word}`)]], [/\.go$/, [re(`^func\\s+(?:\\([^)]*\\)\\s*)?${word}`), re(`^type\\s+${word}`)]],
  [/\.rb$/, [re(`^\\s*(?:def|class|module)\\s+(?:self\\.)?${word}`)]], [/\.sql$/i, [/^\s*create\s+(?:table|view|index|unique\s+index)\s+(?:if\s+not\s+exists\s+)?["`[]?(\w+)/i]],
  [/\.(php|java|cs|kt|swift|rs|dart|scala)$/, [re(`^\\s*(?:(?:pub(?:\\([^)]*\\))?|public|private|protected|internal|static|final|abstract|async|override|open|sealed|data|partial|unsafe)\\s+)*(?:function|fn|func|fun|class|struct|enum|trait|interface|record|mod|protocol)\\s+&?${word}`)]],
];
/** Names that one pattern for each line cannot see: methods of a class, also with values on several lines, and several names in one export. */
const mods = '(?:(?:public|private|protected|static|async|override|readonly|get|set)\\s+)*', notMethod = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'function', 'return', 'constructor', 'super', 'do', 'using', 'await', 'else']);
const method = re(`^\\s+${mods}\\*?#?${word}\\s*(?:<[^>(]*>)?\\((?!\\s*(?:async\\s+)?function\\b)[^;]*\\)\\s*(?::[^={]+)?\\{`), field = re(`^\\s+${mods}#?${word}\\s*=\\s*(?:async\\s*)?(?:\\([^)]*\\)\\s*(?::[^=]+)?|[\\w$]+\\s*)=>`);
const wide = re(`^(\\s+)${mods}\\*?#?${word}\\s*(?:<[^>(]*>)?\\([^)]*$`), several = re('^\\s*export\\s+(?:const|let|var)?\\s*\\{([^}]*)\\}');
function more(lines, i) {
  const l = lines[i], m = method.exec(l) ?? field.exec(l); if (m) return notMethod.has(m[1]) ? [] : [m[1]];
  const w = wide.exec(l); if (w && !notMethod.has(w[2])) { const end = lines.slice(i + 1, i + 15).find((x) => x.startsWith(`${w[1]})`)); return end && /^\s*\)\s*(?::[^;]*)?\{\s*$/.test(end) ? [w[2]] : []; }
  const s = several.exec(l); return s ? s[1].split(',').map((x) => x.split('=')[0].split(/\sas\s|:/).pop().trim()).filter((x) => re(`^${word}$`).test(x) && x !== 'default') : [];
}
/** Which files of this project a file loads. Only links that can be proven from the path. */
function uses(path, text, all) {
  const out = new Set(), dir = posix.dirname(path);
  if (/\.([cm]?[jt]sx?|vue|svelte|astro)$/.test(path)) for (const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const base = posix.normalize(posix.join(dir, m[1])), bare = base.replace(/\.[cm]?jsx?$/, '');
    const hit = [base, ...['ts', 'tsx', 'js', 'jsx', 'mjs', 'vue', 'svelte'].flatMap((x) => [`${bare}.${x}`, `${base}.${x}`, `${base}/index.${x}`])].find((x) => all.has(x));
    if (hit) out.add(hit);
  }
  if (path.endsWith('.py')) for (const m of text.matchAll(/^\s*(?:from\s+(\.*)([\w.]*)\s+import|import\s+([\w.]+))/gm)) {
    const name = (m[2] ?? m[3] ?? '').replaceAll('.', '/'), up = m[1] ? posix.join(dir, ...Array(m[1].length - 1).fill('..')) : '';
    const hit = [`${name}.py`, `${name}/__init__.py`].map((x) => posix.normalize(posix.join(up, x))).find((x) => all.has(x));
    if (hit) out.add(hit);
  }
  return [...out].filter((x) => x !== path);
}
export function build(root) {
  const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
  const list = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter((x) => x && x.length < 201 && !/[\s"'`<>\\]/.test(x) && !secret.test(x) && !skip.test(x)).sort(), all = new Set(list), out = [];
  for (const path of list) {
    let size; try { const s = statSync(join(root, path)); if (!s.isFile()) continue; size = s.size; } catch { continue; }
    const kind = kinds.find(([k]) => k.test(path))?.[1], text = size < 400_000 && (kind || /\.(css|scss|html|md|jsonc?|ya?ml|toml|sh)$/.test(path)) ? readFileSync(join(root, path), 'utf8') : '';
    const lines = text ? text.split('\n') : [], names = [];
    if (kind) lines.forEach((l, i) => { if (l.length < 500) for (const k of kind) { const m = k.exec(l); if (m && m[1].length < 81) { names.push([m[1], i + 1]); return; } } if (kind === js && l.length < 500) for (const x of more(lines, i)) if (x.length < 81) names.push([x, i + 1]); });
    out.push([path, lines.length, names, kind ? uses(path, text, all) : []]);
  }
  return out;
}
export function find(map, query) {
  const q = query.toLowerCase(), names = map.flatMap(([p, , n]) => n.filter(([x]) => x.toLowerCase().includes(q)).map(([x, l]) => [p, l, x]));
  names.sort((a, b) => Number(b[2].toLowerCase() === q) - Number(a[2].toLowerCase() === q) || a[2].length - b[2].length);
  return [...names.slice(0, 12).map(([p, l, x]) => `${p}:${l} ${x}`), ...map.filter(([p]) => p.toLowerCase().includes(q)).slice(0, 8).map(([p, l]) => `${p} (${l} lines)`)];
}
/** The saved key belongs to one address, so it can never be sent to another one. */
async function secretKey(origin) {
  if (process.env.BAYAFLOCK_KEY) return process.env.BAYAFLOCK_KEY;
  const file = join(homedir(), '.bayaflock');
  let keys = {}; try { keys = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first time */ }
  if (typeof keys[origin] === 'string') return keys[origin];
  if (!process.stdin.isTTY) throw new Error(`No agent key saved for ${origin}. The owner has to run this once in a terminal, or set BAYAFLOCK_KEY.`);
  const io = createInterface({ input: process.stdin, output: process.stdout }), k = (await io.question(`Agent key for ${origin} (starts with baya_): `)).trim(); io.close();
  if (!/^baya_\w+$/.test(k)) throw new Error('This is not an agent key.');
  writeFileSync(file, JSON.stringify({ ...keys, [origin]: k }), { mode: 0o600 }); try { chmodSync(file, 0o600); } catch { /* Windows */ }
  return k;
}
async function main([cmd, ...rest]) {
  const opt = (n) => { const i = rest.indexOf(`--${n}`); return i < 0 ? undefined : rest[i + 1]; };
  let root; try { root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { throw new Error('Run this inside a project that uses Git.'); }
  const map = build(root);
  if (!cmd) { console.log(`${map.length} files, ${map.reduce((n, x) => n + x[2].length, 0)} names`); for (const x of [...map].sort((a, b) => map.filter((y) => y[3].includes(b[0])).length - map.filter((y) => y[3].includes(a[0])).length).slice(0, 10)) { const n = map.filter((y) => y[3].includes(x[0])).length; if (n) console.log(`${x[0]} is used by ${n} file${n > 1 ? 's' : ''}`); } return; }
  if (cmd === 'find' && rest[0]) { const r = find(map, rest.join(' ')); console.log(r.join('\n') || `"${rest.join(' ')}" is not in the map. The map leaves out secrets, lock files, build folders and names with spaces. If it is none of these, do not assume it exists.`); process.exitCode = r.length ? 0 : 1; return; }
  if (cmd === 'uses' && rest[0]) { const file = posix.normalize(rest[0].replaceAll('\\', '/')); if (!map.some((x) => x[0] === file)) throw new Error(`${file} is not in the map.`); console.log(map.filter((x) => x[3].includes(file)).map((x) => x[0]).join('\n') || 'No file uses it, as far as the map can see.'); return; }
  if (cmd === 'push') {
    const project = opt('project'), url = new URL('/map', opt('url') ?? process.env.BAYAFLOCK_URL ?? 'https://bayaflock.com');
    if (!project) throw new Error('Add --project and the id shown in BayaFlock.');
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('The address must start with https://');
    if (map.length > 5000) throw new Error('This project has more than 5,000 files. That is too many for a map.');
    // Very large projects keep fewer names for each file, so the map stays under the limit.
    let max = 300, data; do { data = JSON.stringify({ project, files: map.map(([p, l, n, u]) => [p, l, n.slice(0, max), u.slice(0, 100)]) }); if (Buffer.byteLength(data) < 880_000) break; max = Math.floor(max / 2); } while (max);
    if (!max) throw new Error('This project is too large for a map. Use Graphify for it.');
    if (max < 300) console.log(`Large project: at most ${max} names for each file were kept.`);
    const r = await fetch(url, { method: 'POST', redirect: 'error', headers: { authorization: `Bearer ${await secretKey(url.origin)}`, 'content-type': 'application/json' }, body: data }), a = await r.json().catch(() => ({}));
    if (r.status === 401) throw new Error(`This agent key no longer works. Remove it from ${join(homedir(), '.bayaflock')} and run this again.`);
    if (!r.ok) throw new Error(a.error ?? `BayaFlock answered ${r.status}.`);
    console.log(`Map saved: ${a.files} files, ${a.names} names.`); return;
  }
  console.log('Use: map.mjs | find WORD | uses FILE | push --project ID [--url ADDRESS]'); process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exitCode = 1; });
