<p align="center"><img src="images/bayaflock.png" alt="BayaFlock: spend your AI plan on building, not on wandering" width="100%"></p>

<h1 align="center">BayaFlock</h1>

<p align="center"><b>Give every AI coding agent one task, a short brief and a map of the real code.</b><br>Fewer tokens. No side jobs. A map that says when a file does not exist.</p>

<p align="center">
<a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-2f7d52" alt="Licence: MIT"></a>
<img src="https://img.shields.io/badge/Node.js-20%2B-12402f" alt="Node.js 20 or newer">
<img src="https://img.shields.io/badge/packages%20needed-0-ffd22e" alt="No packages needed">
<img src="https://img.shields.io/badge/works%20with-MCP-c8321a" alt="Works with MCP">
</p>

<p align="center"><a href="#try-the-code-map-in-one-minute">Try it</a> &nbsp;|&nbsp; <a href="#how-a-big-project-stays-easy">Big projects</a> &nbsp;|&nbsp; <a href="#why-agents-go-wrong-and-what-helps">Why it helps</a> &nbsp;|&nbsp; <a href="#the-app">The app</a> &nbsp;|&nbsp; <a href="#questions">Questions</a></p>

AI coding agents drift into side jobs, read far too much code, and report files and functions that do not exist. BayaFlock keeps **Claude Code, Codex, Gemini CLI, Cursor** and other AI agents on one task at a time.

> **Early version.** The two small programs in this repository work today. The BayaFlock app is not open to the public yet. Watch this repository to hear when it is.

## Try the code map in one minute

One file, no packages, no account. It needs Node.js 20 and Git.

```bash
curl -O https://raw.githubusercontent.com/Bayaflock/bayaflock/main/map.mjs
node map.mjs                    # what is in this project
node map.mjs find order         # where is it?
node map.mjs uses src/pay.ts    # which files use this one?
```

Ask for something that is not there, and the agent gets a straight answer instead of room to guess:

```text
$ node map.mjs find createCheckout
"createCheckout" is not in the map. The map leaves out secrets, lock files, build folders
and names with spaces. If it is none of these, do not assume it exists.
```

Then copy [AGENTS.md](AGENTS.md) into your project. It tells your agent to look in the map first, do one task and report what it did not check.

**Your code stays on your computer.** The map holds file paths, line counts and names of functions. Files that usually hold secrets are left out.

<details>
<summary><b>Languages it reads</b></summary>

JavaScript, TypeScript, Vue, Svelte, Astro, Python, Go, Ruby, PHP, Java, C#, Kotlin, Swift, Rust, Dart, Scala and SQL. It finds names by pattern, so unusual code can be missed. For a deeper graph that knows which function calls which, use [Graphify](https://graphify.com/).

</details>

<details>
<summary><b>See the limits of your Claude plan in the terminal</b></summary>

`usage.mjs` puts context, 5-hour limit and weekly limit into the Claude Code status line. Claude Code hands these numbers to the program itself. It never sees your sign-in.

```json
{ "statusLine": { "type": "command", "command": "node ~/usage.mjs" } }
```

</details>

## How a big project stays easy

Nobody can keep a hundred open tasks in mind. In BayaFlock you do not have to. Every task knows what it waits for and what it opens up. Finish one, and the next ones unlock.

<p align="center"><img src="images/path.gif" alt="A sample project with 14 tasks. Three birds stand for three agents. When a task is done, its lines turn green and the tasks behind it unlock." width="100%"></p>

1. **Split.** An idea becomes small tasks, each with a clear finish line. Too big? Split it again.
2. **Unlock.** Agents only get tasks that are ready, one each. Independent tasks run side by side.
3. **Approve.** You see what changed, what was checked and what was not. Your yes opens the next step.

## Why agents go wrong, and what helps

| What goes wrong | What BayaFlock does |
|---|---|
| **Distraction.** The agent starts side jobs | One task at a time. No new task until this one is handed in |
| **Made-up code.** It names files that do not exist | `find_code` says when something is missing. Once BayaFlock has the code map, hand-ins that name unknown files are marked for you |
| **Wasted tokens.** It reads the whole project again | A short brief with the files to look at first |
| **The same question twice** | Your answers and corrections are kept and passed to every agent whose task they fit |
| **An expensive model for a small job** | Each task has a level, so simple work can go to a smaller model |
| **Guessing.** A fact is missing | The agent asks you and stops |
| **Marking its own work** | A second agent can check it. The builder cannot |
| **Risky steps** | The agent must ask before it deploys, deletes, changes a live database or spends money |

AI can still make mistakes. BayaFlock makes them easier to catch before they count.

## The app

**One chat for all agents.** Claude, ChatGPT and Codex answer in the project. Plans and findings become tasks only after your yes.

![Project chat with a finding about failing tests in a pull request](images/chat.png)

**Proof before approval.** This hand-in names a file that is not in the code map, so BayaFlock points it out.

![Approval card with a warning that src/payments/stripe.ts is not in the code map](images/proof.png)

**On your phone.** One next step on Home, the cost of what you build, and a team of models for simple and hard work.

![Three phone screens: home with working agents, monthly cost of a project, and models for each kind of work](images/phone.png)

*Screenshots show the real app with made-up sample data.*

## What is open and what is not

| Part | Licence |
|---|---|
| Everything in this repository: map and usage programs, agent rules, documentation | [MIT](LICENSE). Use, change and sell it |
| The BayaFlock app and website | Not open source, not published here |
| The name BayaFlock and the bird | Not covered by the MIT licence. See [NAME.md](NAME.md) |

## Questions

**Does it stop hallucinations?** Not completely; nothing does. It checks file names against your real code, makes agents say what they did not check, and leaves the last word to you.

**Does it replace Claude Code, Codex or Cursor?** No. They do the work. BayaFlock gives them the next task and brings the decisions to you.

**Do I need to know how to code?** For the app, no. The map program runs in a terminal.

**Why the name?** Baya weavers are small birds that nest in colonies and weave each nest strand by strand.

## Help and safety

Found a bug? Open an issue. Found a security problem? Read [SECURITY.md](SECURITY.md) first. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md). If the map saves you time, a star helps others find it.

BayaFlock is independent. It is not connected to or endorsed by the companies whose products are named here.
