<p align="center"><a href="https://bayaflock.com"><img src="images/bayaflock.png" alt="BayaFlock: one person, a whole flock of AI agents. A phone shows that an agent claims all tests pass, while the real result is 2 of 12 failed." width="100%"></a></p>

<h1 align="center">BayaFlock: the command centre for your AI agents</h1>

<p align="center"><b>Turn an idea into small tasks. Give each AI agent one of them. See what the tests really say.</b><br>For Claude, ChatGPT, Codex, Cursor, VS Code and every agent that speaks MCP. You steer from your phone.</p>

<p align="center"><a href="https://bayaflock.com/app/"><img src="https://img.shields.io/badge/Start%20free-bayaflock.com-ffd22e?style=for-the-badge&labelColor=12402f" alt="Start free on bayaflock.com" height="42"></a></p>

<p align="center"><a href="#four-problems-and-what-happens-here">What it solves</a> &nbsp;|&nbsp; <a href="#what-you-save">Savings</a> &nbsp;|&nbsp; <a href="#how-a-big-project-stays-easy">Big projects</a> &nbsp;|&nbsp; <a href="#everything-it-does">Features</a> &nbsp;|&nbsp; <a href="#try-the-code-map-in-one-minute">Free tools</a> &nbsp;|&nbsp; <a href="#questions">Questions</a></p>

<p align="center"><a href="https://bayaflock.com/#film"><img src="images/film.gif" alt="Film: an AI agent says that all tests pass. Then the owner's own laptop runs them: 2 of 12 fail. The agent fixes them, and 12 of 12 pass." width="100%"></a></p>

<p align="center"><b>Agents promise. Your own computer proves.</b><br><a href="https://bayaflock.com/#film">Watch the whole film with sound, 1:41</a>. Real app and real test runs, with a made-up project. The agent in the film follows a script.</p>

## Short on time? 30 seconds each

<p align="center"><a href="https://bayaflock.com/videos/"><img src="images/reels.gif" alt="Four short videos next to each other: an agent claims that all tests pass, a cricket umpire reviews the word done, a page of code that agents read too much of, and a rocket that waits for everybody to say go." width="100%"></a></p>

<p align="center"><a href="https://bayaflock.com/videos/#proof">All tests pass?</a> &nbsp;|&nbsp; <a href="https://bayaflock.com/videos/#cricket-review">Done! Or is it?</a> &nbsp;|&nbsp; <a href="https://bayaflock.com/videos/#save-tokens">Agents read too much</a> &nbsp;|&nbsp; <a href="https://bayaflock.com/videos/#rocket">Ready for launch?</a> &nbsp;|&nbsp; <a href="https://bayaflock.com/videos/">all twelve with sound</a></p>

> **The goal:** one person can finish projects that used to need a team, without burning tokens, losing track or trusting blindly.
> The app is an early version and free to try. Paid projects are not on sale yet.

## Four problems, and what happens here

<table>
<tr><td width="50%"><img src="images/save.png" alt="They read too much. Here they get a short brief. 50,000 tokens to find the way alone, 9,000 with a brief and a code map." width="100%"></td><td width="50%"><img src="images/focus.png" alt="They wander off. Here they hold one task." width="100%"></td></tr>
<tr><td><img src="images/truth.png" alt="They claim it works. Here your own machine checks. The agent writes: all tests pass. Your laptop says: 2 of 12 failed." width="100%"></td><td><img src="images/decide.png" alt="They need watching. Here they call you before risky steps." width="100%"></td></tr>
</table>

## What you save

| | An agent alone | With BayaFlock |
|---|---|---|
| **Finding its way** in a project with 20,000 lines | about 50,000 tokens | about 9,000 tokens |
| **Model for simple work** | often the most expensive one | each task has a level, so a small model can take it |
| **Your answers** | asked again in every new chat | kept, and given to every agent whose task they fit |
| **Work that "passes"** | you find out later | the real test result stands next to the claim |

The token numbers are a calculated example, not a promise: 10 tokens for each line, a quarter of the code opened to find the way, against a brief of 300 tokens and 6 opened files. [Try it with your own numbers.](https://bayaflock.com/#saving)

## See it

<p align="center"><img src="images/phone.png" alt="Three screens of the app: home with the next step and projects as nests, the task list, and a real test result from a laptop" width="100%"></p>

*Real screens with made-up sample data. A project is a nest that fills up while tasks get done.*

## How a big project stays easy

Nobody can keep a hundred open tasks in mind. Here every task knows what it waits for and what it opens up. Finish one, and the next ones unlock.

<p align="center"><img src="images/path.gif" alt="A sample project with 14 tasks. Three birds stand for three agents. When a task is done, its lines turn green and the tasks behind it unlock." width="100%"></p>

1. **Split.** An idea becomes small tasks, each with a clear finish line.
2. **Unlock.** Agents get only tasks that are ready, one each. Independent tasks run side by side.
3. **Approve.** You see what changed, what was checked and what was not. Your yes opens the next step.

## Everything it does

| Plan | Build | Check | Run |
|---|---|---|---|
| Chat that turns ideas into tasks | Any agent through MCP or plain web calls | Real tests on your computer or VPS | Code in your GitHub, app in your Cloudflare |
| Costs of the services before you build | Work levels for small and strong models | A second agent looks at the work | Payment keys never go into BayaFlock |
| Ready plans for shops, bookings, courses, web apps and phone apps | Shared memory for all agents | Unknown file names are marked | Website watch and safety check |
| Search in projects, decisions and chats | One look at your week: finished tasks, real tests, saved reading | A list of devices that are signed in | A progress page you can send to a customer |
| Copy a whole project | Plan drafts and answers from models in your own OpenRouter account | Merge from your phone when no test has failed | Download everything at any time |

AI can still make mistakes. BayaFlock makes them easier to catch before they count.

## Try the code map in one minute

One file, no packages, no account. It needs Node.js 20 and Git, and it is free under the MIT licence.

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

## Real test results from your own machine

`runner.mjs` lets [BayaFlock](https://bayaflock.com) start commands that you allowed in one project folder, on a laptop, in VS Code or on a VPS. An agent can say "all tests pass". This program shows if that is true.

```sh
cd my-project
curl -fsSLo ~/bayaflock.mjs https://bayaflock.com/runner.mjs
node ~/bayaflock.mjs --code YOUR-CODE     # BayaFlock shows the code under Machines
```

- It opens every connection itself. No open ports, no SSH key for anybody.
- BayaFlock sends the name `test`, never a command line. The list of commands stays in your home folder.
- With Docker, a command gets a copy of the project without `.env` files. It cannot touch your real folder, has no internet unless you allow it, and stops after 10 minutes. Packages are downloaded in a step before, where no code of the project is started. Files that could choose another compiler or package tool are taken away for that step.
- In a repository with several packages, only the folder you connected is tested.
- Tested with Docker on Linux. Windows, macOS, pnpm and yarn are still waiting for their first real test. Reports are welcome.
- `.env` values and common kinds of keys are removed from the output. That is a safety net, not a promise, so tests should not print secrets.

## Coming next: BayaCast

Social media for the same one person. BayaCast will be a free, open source tool to collect ideas, plan posts, schedule them and answer comments, on its own or with your AI agent.

- **Yours.** It runs in your own Cloudflare account, with your own AI agent and your own keys.
- **No markup.** You pay the networks, your AI and Cloudflare directly. We add nothing to their prices.
- **You approve.** An agent writes the drafts. By default, nothing goes out before you say yes.

BayaCast is being planned and cannot be used yet. Optional paid add-ons are planned too. It will have its own repository under the AGPL-3.0 licence. Which network should come first? [Open an issue](https://github.com/Bayaflock/bayaflock/issues) and tell us.

## Guides

- [How to run several AI agents on one project](https://bayaflock.com/guides/run-multiple-ai-agents/)
- [How to use fewer tokens with AI coding agents](https://bayaflock.com/guides/save-ai-tokens/)
- [The AI agent says all tests pass. Is it true?](https://bayaflock.com/guides/check-ai-agent-work/)
- [Build a phone app with AI agents and Expo](https://bayaflock.com/guides/build-phone-app-with-ai/)

## What is open and what is not

| Part | Licence |
|---|---|
| Everything in this repository: map, machine and usage programs, agent rules, documentation | [MIT](LICENSE). Use, change and sell it |
| The BayaFlock app and website | Not open source, not published here |
| BayaCast, once it is published | AGPL-3.0, in its own repository. Its paid add-ons are not open source |
| The names BayaFlock and BayaCast and the bird | Not covered by the MIT licence. See [NAME.md](NAME.md) |

## Questions

**Does it stop hallucinations?** Not completely; nothing does. It checks file names against your real code, makes agents say what they did not check, and leaves the last word to you.

**Does it replace Claude Code, Codex or Cursor?** No. They do the work. BayaFlock gives them the next task and brings the decisions to you.

**What does it cost?** One project is free, with 100 runs a month and three agents. Each further project will cost $5 a month and bring 500 runs. Paid projects are not on sale yet. A run is one agent taking one task. You can [earn more runs](https://bayaflock.com/#earn): show the badge, invite somebody, write about what you build or report a bug. A critical text counts the same as a friendly one, and there is no reward for stars. AI models and Cloudflare are paid to their makers, and nothing is added on top.

**Do I need to know how to code?** For the app, no. The map program runs in a terminal.

**Why the name?** Baya weavers are small birds that nest in colonies and weave each nest strand by strand.

## Help and safety

Found a bug? Open an issue. Found a security problem? Read [SECURITY.md](SECURITY.md) first. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md). If the map saves you time, a star helps others find it.

BayaFlock is independent. It is not connected to or endorsed by the companies whose products are named here.
