#!/usr/bin/env node
// BayaFlock machine program. MIT License. https://github.com/Bayaflock/bayaflock
// Runs the commands YOU allowed in one folder of this computer when you or your agents ask for them in BayaFlock.
// - It opens every connection itself. Nothing from outside can reach in.
// - BayaFlock sends only the NAME of a command. The command lines stay in a file in your home folder.
// - With Docker, a command gets a copy of the project without .env files and ignored files. It cannot see or change your real
//   folder and has no internet. Only the step that downloads packages is online, and no code of the project is started there.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, hostname, platform, release } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), win = platform() === 'win32', IMAGE = 'node:22-bookworm-slim', LIMIT = 10 * 60;
const flag = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[i + 1]; };
const has = (n) => args.includes(`--${n}`);
let current = null;
const trash = new Set();
/** Ends a running command and removes its storage before the program stops. */
const tidy = () => { current?.(); for (const v of trash) spawnSync('docker', ['volume', 'rm', '-f', v], { stdio: 'ignore', timeout: 20_000 }); };
const stop = (t, code = 1) => { tidy(); console.error(t); process.exit(code); };
if (Number(process.versions.node.split('.')[0]) < 22) stop('Please install Node.js 22 or newer from https://nodejs.org and try again.');
const folder = realpathSync(typeof flag('folder') === 'string' ? flag('folder') : process.cwd());
const home = join(process.env.BAYAFLOCK_HOME ?? homedir(), '.bayaflock'), file = join(home, `${createHash('sha256').update(folder).digest('hex').slice(0, 12)}.json`);
const load = () => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);
const save = (c) => { mkdirSync(home, { recursive: true, mode: 0o700 }); writeFileSync(file, JSON.stringify(c, null, 2), { mode: 0o600 }); if (!win) chmodSync(file, 0o600); };
const time = () => new Date().toLocaleTimeString();
const okName = /^[a-z0-9][a-z0-9-]{0,29}$/;

const git = (dir, ...a) => { const r = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'submodule.recurse=false', ...a], { cwd: dir, encoding: 'utf8', timeout: 120_000, maxBuffer: 64e6, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); return r.status === 0 ? r.stdout.trim() : null; };
const docker = () => spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], { encoding: 'utf8', timeout: 15_000, shell: win }).status === 0;

/** Looks at the project and suggests commands. Nothing is allowed before the person says yes. */
function suggest() {
  const c = Object.create(null), there = (f) => existsSync(join(folder, f)), pm = there('pnpm-lock.yaml') ? 'pnpm' : there('yarn.lock') ? 'yarn' : 'npm';
  if (there('package.json')) {
    let p = {}; try { p = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')); } catch { /* unreadable: suggest nothing from it */ }
    const prepare = pm === 'npm' ? `npm ${there('package-lock.json') ? 'ci' : 'install'} --ignore-scripts --git=git --script-shell=sh --no-audit --no-fund`
      : `mkdir -p /box/tools/bin && corepack enable --install-directory /box/tools/bin && ${pm === 'pnpm' ? 'pnpm install --ignore-scripts --ignore-pnpmfile' : 'rm -rf .yarnrc .yarnrc.yml .yarn/plugins && if yarn --version | grep -q ^1; then yarn install --ignore-scripts; else yarn install; fi'}`;
    for (const s of ['test', 'lint', 'typecheck', 'check', 'build']) if (p.scripts?.[s] && !/no test specified/.test(p.scripts[s])) c[s] = { run: `${pm} run ${s}`, prepare };
    if (p.dependencies?.expo) { c['expo-check'] = { run: 'npx --yes expo-doctor', prepare, network: true }; c['expo-export'] = { run: 'npx expo export --output-dir /tmp/expo-out', prepare }; }
  }
  if (there('pytest.ini') || there('pyproject.toml') || there('tests/conftest.py')) c['py-test'] = { run: 'PYTHONPATH=/box/tools/py python3 -m pytest -q', prepare: `${there('requirements.txt') ? "if grep -Eq '^ *(-e|--editable|-r|-c|\\.|/|file:|git\\+)|@ *(file|git)' requirements.txt; then echo 'requirements.txt may only name packages from PyPI.'; exit 1; fi; " : ''}pip install -q --only-binary=:all: --target /box/tools/py ${there('requirements.txt') ? '-r requirements.txt ' : ''}pytest`, image: 'python:3.13-slim' };
  if (there('Cargo.toml')) c['cargo-test'] = { run: 'cargo test --offline', prepare: 'rm -rf .cargo && cargo fetch', image: 'rust:1-slim' };
  if (there('go.mod')) c['go-test'] = { run: 'go test ./...', prepare: 'go mod download', image: 'golang:1' };
  return c;
}
const show = (c) => Object.entries(c.commands).map(([n, x]) => `  ${n.padEnd(14)} ${x.run}${x.ask ? '   (only you, not agents)' : ''}${x.network ? '   (with internet)' : ''}${x.prepare && c.sandbox === 'docker' ? `\n  ${''.padEnd(14)} before it, with internet: ${x.prepare}` : ''}`).join('\n') || '  none yet';
const info = (c) => ({ os: `${{ win32: 'Windows', darwin: 'macOS', linux: 'Linux' }[platform()] ?? platform()} ${release()}`.slice(0, 60), sandbox: c.sandbox, commands: Object.entries(c.commands).map(([name, x]) => ({ name, ask: !!x.ask })) });
async function ask(q, def = '') { if (has('yes')) return def; if (!process.stdin.isTTY) stop('Nobody can answer here. Add --yes to accept the suggestions.'); const io = createInterface({ input: process.stdin, output: process.stdout }); const a = (await io.question(q)).trim(); io.close(); return a || def; }

async function call(c, path, data, key = true) {
  const r = await fetch(`${c.url}/machine/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${c.key}` } : {}) }, body: JSON.stringify(data ?? {}), signal: AbortSignal.timeout(20_000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error ?? `Error ${r.status}`), { status: r.status });
  return d;
}
async function pair(code) {
  const url = (typeof flag('url') === 'string' ? flag('url') : 'https://bayaflock.com').replace(/\/+$/, '');
  if (!/^https:\/\//.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) stop('The address must start with https://');
  if (folder === realpathSync(homedir()) || folder === '/' || /^[A-Z]:\\$/.test(folder)) stop('Go into the folder of ONE project first (cd my-project), then run this again.');
  const s = { commands: suggest() }, sandbox = has('no-sandbox') ? 'none' : docker() ? 'docker' : null;
  if (!sandbox) stop(`Docker is not running here. It keeps the commands away from the rest of this computer.\n- Install it from https://docs.docker.com/get-started/get-docker/ and start it, then run this again.\n- Or add --no-sandbox. Then the commands can read and change everything your user account can. Do that only on a computer without private files.`);
  console.log(`\nFolder:  ${folder}\nSandbox: ${sandbox === 'docker' ? 'Docker. Commands get a copy without .env files.' : 'NONE. Commands can reach everything your account can.'}\n\nThese commands may be started from BayaFlock:\n${show({ ...s, sandbox })}\n`);
  if (!Object.keys(s.commands).length) { const run = await ask('No known command found. Which command tests this project? '); if (!run) stop('Nothing to allow.'); s.commands.test = { run }; }
  if (!/^y/i.test(await ask('Allow them? You can change this later. (y/n) ', 'y'))) stop('Nothing was connected.');
  const name = String(typeof flag('name') === 'string' ? flag('name') : await ask(`Name of this machine (${hostname()}): `, hostname())).slice(0, 40), c = { url, folder, sandbox, commands: s.commands };
  const r = await call(c, 'pair', { code, name, ...info(c) }, false).catch((e) => stop(e.message));
  save({ ...c, key: r.key }); console.log(`\nConnected to "${r.project}". The key stays in ${file}.`);
}

const secretFile = (n) => /^(\.env(\..+)?|\.dev\.vars(\..+)?|.*\.(pem|key|p12|jks|keystore))$/i.test(n) && !/\.(example|sample|template)$/i.test(n);
const wanted = (f) => !secretFile(basename(f)) && !f.split('/').some((x) => x === 'node_modules' || x === '.git');
const inGit = () => { for (let d = folder; ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return true; if (dirname(d) === d) return false; } };
/** Files that belong to the project, with their content. Ignored files, .env files and keys are left out. */
function* folderFiles() {
  const g = git(folder, 'ls-files', '-co', '--exclude-standard', '-z'), list = [];
  if (g !== null) list.push(...g.split('\0').filter(Boolean));
  else if (inGit()) throw new Error('Git could not list the files of this folder. Run "git status" there and fix what it says.');
  else (function walk(d) { for (const x of readdirSync(join(folder, d), { withFileTypes: true })) { if (['node_modules', '.git', '.venv', 'target', 'dist'].includes(x.name)) continue; const p = d ? `${d}/${x.name}` : x.name; if (x.isDirectory()) walk(p); else list.push(p); } })('');
  for (const f of new Set(list)) if (wanted(f)) { let i; try { i = lstatSync(join(folder, f)); } catch { continue; /* deleted, but not committed yet */ } if (i.isSymbolicLink()) yield { name: f, link: readlinkSync(join(folder, f)) }; else if (i.isFile()) yield { name: f, data: readFileSync(join(folder, f)) }; }
}
/** The same for a commit. It reads the stored files directly, so no setting in the branch can hide tests or start anything. */
function* commitFiles(sha) {
  // Only the connected folder, also when it is one part of a larger repository.
  const part = (git(folder, 'rev-parse', '--show-prefix') ?? '').replace(/\/$/, ''), t = git(folder, 'ls-tree', '-r', '-z', '--full-tree', part ? `${sha}:${part}` : sha); if (t === null) throw new Error(part ? `The branch has no folder "${part}".` : 'The branch could not be read.');
  for (const l of t.split('\0').filter(Boolean)) {
    const [, mode, type, id, name] = /^(\d+) (\w+) (\w+)\t([\s\S]+)$/.exec(l) ?? []; if (type !== 'blob' || !wanted(name)) continue;
    const r = spawnSync('git', ['cat-file', 'blob', id], { cwd: folder, maxBuffer: 500e6 }); if (r.status !== 0) throw new Error(`${name} could not be read.`);
    yield mode === '120000' ? { name, link: r.stdout.toString() } : { name, data: r.stdout };
  }
}
/** Packs files for the container. Written here, so no other program is needed on Windows, Mac or Linux. */
function pack(list) {
  const out = []; let size = 0;
  const head = (name, n, type, link = '') => { const h = Buffer.alloc(512); h.write(name.slice(0, 100), 0, 100); h.write('0000755\0', 100); h.write('0000000\0', 108); h.write('0000000\0', 116); h.write(`${n.toString(8).padStart(11, '0')}\0`, 124); h.write('00000000000\0', 136); h.write('        ', 148); h.write(type, 156); h.write(link.slice(0, 100), 157, 100); h.write('ustar\x0000', 257, 'latin1'); h.write(`${h.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0')}\0 `, 148); return h; };
  const add = (name, data, type, link) => { out.push(head(name, data.length, type, link), data, Buffer.alloc((512 - (data.length % 512)) % 512)); size += data.length; if (size > 400e6) throw new Error('This project is larger than 400 MB. Put large files into .gitignore.'); };
  const pair = (k, v) => { const body = ` ${k}=${v}\n`; let n = Buffer.byteLength(body); while (Buffer.byteLength(`${n}`) + Buffer.byteLength(body) !== n) n = Buffer.byteLength(`${n}`) + Buffer.byteLength(body); return `${n}${body}`; };
  for (const { name, data = Buffer.alloc(0), link } of list) { add('pax', Buffer.from(pair('path', name) + (link === undefined ? '' : pair('linkpath', link))), 'x'); add('file', data, link === undefined ? '0' : '2', link === undefined ? '' : 'link'); }
  out.push(Buffer.alloc(1024)); return Buffer.concat(out);
}
/** Values of .env files and things that look like keys never leave this computer. */
function clean(t) {
  const values = [], look = (d, deep) => { let l = []; try { l = readdirSync(d, { withFileTypes: true }); } catch { return; } for (const x of l) { const p = join(d, x.name);
    if (x.isDirectory()) { if (deep && !['node_modules', '.git', '.venv', 'target'].includes(x.name)) look(p, deep - 1); }
    else if (x.isFile() && /^\.(env|dev\.vars)/.test(x.name)) try { if (lstatSync(p).size < 200_000) for (const l of readFileSync(p, 'utf8').split(/\r?\n/)) { const v = /^\s*(?:export\s+)?[\w.-]+\s*=\s*(.*)$/.exec(l)?.[1]?.trim(); if (!v) continue; const q = /^(["'`])(.*?)\1/.exec(v); values.push(q ? q[2] : v.replace(/\s+#.*$/, ''), v); } } catch { /* unreadable */ } } };
  look(folder, 3);
  for (const v of [...new Set(values)].filter((v) => v.length >= 6).sort((a, b) => b.length - a.length)) t = t.replaceAll(v, '[hidden]');
  return t.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(-----END [^-]*-----|$)/g, '[hidden key]')
    .replace(/\b([a-z][\w+.-]*:\/\/[^\s:/@]*):[^\s@/]+@/gi, '$1:[hidden]@').replace(/\b(bearer|basic)\s+[\w+/.=~-]{6,}/gi, '$1 [hidden]')
    .replace(/(?:sk|pk|rk|ghp|gho|ghs|github_pat|glpat|npm|xox[abps]|whsec|baya|bayam|AKIA|ASIA|AIza|eyJ)[-_A-Za-z0-9.]{12,}/g, '[hidden]')
    .replace(/([\w.-]*(?:password|passwd|pwd|secret|token|api[-_]?key|access[-_]?key|private[-_]?key|credential)[\w.-]*["']?\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s"',;]+)/gi, '$1[hidden]').replace(/[^\x09\x0a\x20-\x7e\u00a0-\uffff]/g, '');
}
/** Starts a program and keeps the end of its output. "input" goes in. */
function start(cmd, a, { cwd = folder, env = process.env, shell = false, seconds = LIMIT, input, box } = {}) {
  return new Promise((done) => {
    let out = '', late = false, ended = false; const child = spawn(cmd, a, { cwd, env, shell, detached: !win && !box, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    const kill = () => { if (box) spawnSync('docker', ['kill', box], { stdio: 'ignore' }); if (win) spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' }); else try { if (box) child.kill('SIGKILL'); else process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ } if (box) spawnSync('docker', ['kill', box], { stdio: 'ignore' }); };
    const clock = setTimeout(() => { late = true; kill(); }, seconds * 1000), add = (b) => { out = (out + b.toString()).slice(-60_000); };
    const end = (code) => { if (ended) return; ended = true; clearTimeout(clock); current = null; done({ code: late ? 124 : code ?? 1, out: late ? `${out}\nStopped, because it took longer than ${seconds < 120 ? `${seconds} seconds` : `${Math.round(seconds / 60)} minutes`}.` : out }); };
    child.stdout.on('data', add); child.stderr.on('data', add); child.on('error', (e) => { out += `\n${e.message}`; end(127); }); child.on('close', end); current = kill;
    if (input) { child.stdin.on('error', () => {}); child.stdin.end(input); }
  });
}
const quiet = (...a) => spawnSync('docker', a, { encoding: 'utf8', timeout: 60_000 }).status === 0, ID = `baya-${basename(file, '.json')}`;
const volumes = (start) => (spawnSync('docker', ['volume', 'ls', '-q', '--filter', `name=${start}`], { encoding: 'utf8', timeout: 30_000 }).stdout ?? '').split(/\s+/).filter((v) => v.startsWith(start));
const drop = async (v) => { for (let i = 0; i < 5 && !quiet('volume', 'rm', '-f', v); i++) await new Promise((r) => setTimeout(r, 1000)); trash.delete(v); };
/** One container. It never gets a folder of this computer, only storages of its own. The project is in /box/work, tools are beside it. */
function box(image, mounts, line, network, more = {}) {
  const name = `${ID}-${Date.now()}`, e = { CI: '1', HOME: '/tmp', COREPACK_HOME: '/box/tools/corepack', COREPACK_ENABLE_DOWNLOAD_PROMPT: '0', COREPACK_ENV_FILE: '0', COREPACK_ENABLE_UNSAFE_CUSTOM_URLS: '0', CARGO_HOME: '/box/tools/cargo', GOMODCACHE: '/box/tools/go', EXPO_NO_TELEMETRY: '1', YARN_IGNORE_PATH: '1', YARN_ENABLE_SCRIPTS: 'false', YARN_NODE_LINKER: 'node-modules' };
  return start('docker', ['run', '--rm', ...(more.input ? ['-i'] : []), '--name', name, '--network', network ? 'bridge' : 'none', '--memory', '2g', '--cpus', '2', '--pids-limit', '512', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', ...Object.entries(e).flatMap(([k, v]) => ['-e', `${k}=${v}`]), ...mounts.flatMap((m) => ['-v', m]), '-w', '/box/work', image, 'sh', '-c', `export PATH="/box/tools/bin:$PATH"; ${line}`], { ...more, box: name });
}
// These files could name a program of the branch as the compiler or package tool. They are taken away before the step with internet and come back for the test.
const CALM = "find . -name node_modules -prune -o \\( -name rust-toolchain -o -name rust-toolchain.toml -o -name .corepack.env \\) -exec rm -rf {} + ; ";
async function inDocker(c, x, sha) {
  const image = x.image ?? IMAGE, locks = ['package.json', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'requirements.txt', 'pyproject.toml', 'Cargo.toml', 'Cargo.lock', 'go.mod', 'go.sum'];
  let list; try { list = [...(sha ? commitFiles(sha) : folderFiles())]; } catch (e) { return { code: 125, out: e.message }; }
  if (!quiet('image', 'inspect', image)) { console.log(`${time()}  downloading ${image} once`); const p = await start('docker', ['pull', '-q', image]); if (p.code) return p; }
  const input = pack(list), h = createHash('sha256').update(`${image}\n${x.prepare}\n`); for (const f of list) if (locks.includes(basename(f.name)) && f.data) h.update(f.name).update(f.data);
  // Every run gets a fresh storage. Downloaded packages wait in a second one that no test can change. Branches never share theirs.
  const run = `${ID}-run-${Date.now()}`, deps = sha ? `${ID}-run-deps-${Date.now()}` : `${ID}-deps-${h.digest('hex').slice(0, 16)}`; trash.add(run); if (sha) trash.add(deps);
  try {
    if (x.prepare && !(volumes(deps).length && (await box(image, [`${deps}:/deps:ro`], 'test -f /deps/ready', false)).code === 0)) {
      if (!sha) for (const v of volumes(`${ID}-deps-`)) await drop(v);
      for (const [line, online, more] of [['tar -xof -', false, { input }], [`${CALM}${x.prepare}`, true], [/^npm /.test(x.prepare) ? 'npm rebuild || true' : 'true', false], ['echo ok > /box/ready', false]]) { const p = await box(image, [`${deps}:/box`], line, online, more); if (p.code) { await drop(deps); return { code: p.code, out: `Getting the packages ready failed: ${line}\n${p.out}` }; } }
    }
    const u = await box(image, [`${run}:/box`, ...(x.prepare ? [`${deps}:/deps:ro`] : [])], `${x.prepare ? "cp -a /deps/. /box/ && find /box/work -name node_modules -prune -o ! -type d -exec rm -f {} + && " : ''}tar -xof -`, false, { input });
    if (u.code) return { code: u.code, out: `The copy could not be made.\n${u.out}` };
    return await box(image, [`${run}:/box`], x.run, !!x.network && !sha, { seconds: Number(x.minutes) > 0 ? x.minutes * 60 : LIMIT });
  } finally { await drop(run); if (sha) await drop(deps); }
}
async function work(c, job) {
  const x = Object.hasOwn(c.commands, job.command) ? c.commands[job.command] : null, t = Date.now(), no = (out) => ({ code: 126, out }); let r, sha = null;
  // Looked up before anything runs, so the result belongs to exactly this code.
  let commit = git(folder, 'rev-parse', 'HEAD'), dirty = !!git(folder, 'status', '--porcelain', '--untracked-files=normal', '--ignore-submodules=all');
  if (!x) r = no('This command is not allowed on this machine any more.');
  else if (x.ask && job.agent) r = no('Only the owner may start this command.');
  else if (job.branch && c.sandbox !== 'docker') r = no('Branches run only on machines with a sandbox.');
  else if (job.branch && x.network) r = no('This command uses the internet, so it does not run on other branches.');
  else if (job.branch) {
    sha = /^(?!-)[\w./-]{1,100}$/.test(job.branch) && !job.branch.includes('..') && git(folder, 'fetch', '--no-tags', '--no-recurse-submodules', '--quiet', 'origin', `+refs/heads/${job.branch}:refs/bayaflock/run`) !== null ? git(folder, 'rev-parse', 'refs/bayaflock/run') : null;
    commit = sha; dirty = false; if (!sha) r = { code: 125, out: `The branch "${job.branch}" could not be fetched from origin.` };
  }
  if (!r && c.sandbox === 'docker') r = await inDocker(c, x, sha);
  // Only a few harmless settings are passed on, so keys in your terminal stay out of the command.
  r ??= await start(x.run, [], { shell: true, seconds: Number(x.minutes) > 0 ? x.minutes * 60 : LIMIT, env: { ...Object.fromEntries(['PATH', 'Path', 'HOME', 'USERPROFILE', 'SystemRoot', 'ComSpec', 'PATHEXT', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP', 'TMPDIR', 'LANG', 'SHELL'].filter((k) => process.env[k]).map((k) => [k, process.env[k]])), CI: '1' } });
  console.log(`${time()}  ${job.command}${job.branch ? ` (${job.branch})` : ''}: ${r.code === 0 ? 'passed' : `failed, exit ${r.code}`}`);
  const data = { id: job.id, code: r.code, seconds: Math.round((Date.now() - t) / 1000), output: clean(r.out).slice(-6000), commit, dirty };
  for (let i = 0; i < 6; i++) try { await call(c, 'done', data); return; } catch (e) { if (e.status && e.status < 500 && e.status !== 429) return; await new Promise((s) => setTimeout(s, 5000 * 2 ** i)); }
}
/** Stays connected and waits. While nothing happens it costs almost nothing. */
async function live() {
  let c = load(); if (!c?.key) stop('This folder is not connected yet. In BayaFlock, open More, then Machines, and copy the command from there.');
  if (c.sandbox === 'docker' && !docker()) stop('Docker is not running. Start it, then try again.');
  // After a crash or power cut a container may still be there.
  if (c.sandbox === 'docker') { const old = spawnSync('docker', ['ps', '-aq', '--filter', `name=^baya-${basename(file, '.json')}-`], { encoding: 'utf8', timeout: 30_000 }).stdout?.split(/\s+/).filter(Boolean); if (old?.length) quiet('rm', '-f', ...old); for (const v of volumes(`${ID}-run-`)) quiet('volume', 'rm', '-f', v); }
  console.log(`Folder ${c.folder}\nAllowed:\n${show(c)}\n\nWaiting for work. Press Ctrl+C to stop.`);
  let busy = false, again = false, tries = 0, fails = 0, retry;
  const look = async () => {
    if (busy) { again = true; return; } busy = true;
    try { do { again = false; c = load() ?? c; for (;;) { const { job } = await call(c, 'next', info(c)); fails = 0; if (!job) break; console.log(`${time()}  ${job.command} started`); await work(c, job); } } while (again); }
    catch (e) { if (e.status === 401) stop('This machine was removed in BayaFlock. To connect again, make a new code there.', 0); console.log(`${time()}  ${e.message}. Trying again.`); clearTimeout(retry); retry = setTimeout(look, Math.min(600_000, 5000 * 2 ** fails++)); }
    finally { busy = false; }
  };
  const open = () => {
    const ws = new WebSocket(`${c.url.replace(/^http/, 'ws')}/machine/live`, { headers: { authorization: `Bearer ${c.key}` } }); let beat, heard = Date.now();
    const lost = () => { clearInterval(beat); ws.onclose = ws.onmessage = null; try { ws.close(); } catch { /* already closed */ } setTimeout(() => { look(); open(); }, Math.min(300_000, 2000 * 2 ** tries++)); };
    ws.onopen = () => { setTimeout(() => { if (ws.readyState === 1) tries = 0; }, 30_000); look(); beat = setInterval(() => { if (Date.now() - heard > 130_000) return lost(); ws.send('ping'); }, 40_000); };
    ws.onmessage = (e) => { heard = Date.now(); if (e.data === 'job') look(); };
    ws.onerror = () => {};
    ws.onclose = (e) => {
      clearInterval(beat);
      if (e.code === 4001) stop('This machine was removed in BayaFlock.', 0);
      if (e.code === 4000) stop('The program was started a second time for this folder. This one stops.', 0);
      lost(); // asking again also tells us if the key still counts
    };
  };
  open(); setInterval(look, 15 * 60_000);
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { tidy(); process.exit(0); });

const me = fileURLToPath(import.meta.url), verb = args[0]?.startsWith('--') ? undefined : args[0], need = () => load() ?? stop('This folder is not connected yet.');
if (verb === 'list') { const c = need(); console.log(`${c.folder}\nSandbox: ${c.sandbox}\n${show(c)}`); }
else if (verb === 'allow') {
  const c = need(), [, name, line] = args; if (!okName.test(name ?? '') || !line || line.startsWith('--')) stop('Example: node ~/bayaflock.mjs allow deploy "npm run deploy" --ask --network');
  c.commands[name] = { run: line, ...(has('ask') ? { ask: true } : {}), ...(has('network') ? { network: true } : {}), ...(c.commands[name]?.prepare ? { prepare: c.commands[name].prepare } : Object.values(c.commands).find((x) => x.prepare && !x.image) ? { prepare: Object.values(c.commands).find((x) => x.prepare && !x.image).prepare } : {}) }; save(c); console.log(`Allowed:\n${show(c)}\nIt counts from the next run.`);
}
else if (verb === 'remove') { const c = need(); delete c.commands[args[1]]; save(c); console.log(show(c)); }
else if (verb === 'forget') { for (const v of volumes(`${ID}-`)) quiet('volume', 'rm', '-f', v); rmSync(file, { force: true }); console.log('The key is deleted here. Remove the machine in BayaFlock too.'); }
else if (verb === 'vscode') {
  need(); const f = join(folder, '.vscode', 'tasks.json');
  const task = { label: 'BayaFlock machine', type: 'process', command: 'node', args: [me], isBackground: true, problemMatcher: [], presentation: { reveal: 'silent', panel: 'dedicated' }, runOptions: { runOn: 'folderOpen' } };
  if (existsSync(f)) console.log(`You already have ${f}. Add this to "tasks":\n${JSON.stringify(task, null, 2)}`);
  else { mkdirSync(join(folder, '.vscode'), { recursive: true }); writeFileSync(f, `${JSON.stringify({ version: '2.0.0', tasks: [task] }, null, 2)}\n`); console.log(`Done. Open the folder again in VS Code and allow automatic tasks when it asks. Do not commit this file, because the path is yours: ${f}`); }
}
else if (verb === 'service') {
  need(); if (platform() !== 'linux') stop('This works on Linux servers. On Windows and macOS use "node bayaflock.mjs vscode", or start the program by hand.');
  const name = `bayaflock-${basename(file, '.json')}`, dir = join(homedir(), '.config', 'systemd', 'user'), q = (s) => `"${s.replace(/(["\\$])/g, '\\$1').replace(/%/g, '%%')}"`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.service`), `[Unit]\nDescription=BayaFlock machine for ${basename(folder).replace(/[^\w .-]/g, '')}\nAfter=network-online.target\n\n[Service]\nExecStart=${q(process.execPath)} ${q(me)} --folder ${q(folder)}\nRestart=on-failure\nRestartSec=30\n\n[Install]\nWantedBy=default.target\n`);
  const r = [['daemon-reload'], ['enable', '--now', name]].every((a) => spawnSync('systemctl', ['--user', ...a], { stdio: 'inherit' }).status === 0);
  console.log(r ? `Running. To keep it running after you log out: sudo loginctl enable-linger ${process.env.USER ?? '$USER'}\nLook at it: journalctl --user -u ${name} -f` : `The file ${name}.service is written, but systemd could not start it here. Use screen or tmux instead.`);
}
else if (verb && verb !== 'start') stop('Known: start, list, allow, remove, vscode, service, forget');
else { if (typeof flag('code') === 'string') await pair(flag('code')); await live(); }
