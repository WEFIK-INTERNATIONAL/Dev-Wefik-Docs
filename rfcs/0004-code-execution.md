# RFC-0004: Running code next to the docs

- **Status:** draft
- **Author:** drafted by an AI agent, for the maintainers
- **Opened:** 2026-12-24
- **Discussion closes:** 2027-01-07. Fourteen days instead of seven, because of the holidays
- **Resulting ADR:** ADR-0013, one decision per accepted part
- **Answers:** [brief 01](../briefs/01-code-execution-platform.md). The brief names RFC-0003 and ADR-0010, and both numbers were taken
- **Evidence:** [measurements, threats, sources](0004-evidence.md), and the claims in the brief that turned out to be wrong

## Summary

Under every sample that CI runs, the page states on which versions it ran and where its output changes. A Run
link opens the sample in a playground that others already operate. Both can start now. A runner of our own,
for JavaScript, SQL and Python on the reader's own device, is designed and was tested on a laptop. It waits
for one person: a security reviewer who is not the owner. No server of ours runs anybody's code.

## What is to be decided

| Part | What the reader gets | Upkeep per quarter | Recommendation |
|---|---|---|---|
| [1. Recorded results](#part-1-recorded-results) | "Same output on Node.js 22, 24 and 26", as text under the sample | 6 h | **Start now** |
| [2. Run links](#part-2-run-links) | The sample opens in an existing playground, filled in | 1 h | **Start now** for JavaScript, TypeScript and Rust. 60 more languages once Compiler Explorer agrees |
| [3. Our own runner](#part-3-our-own-runner) | JavaScript, SQL (SQLite) and five Python versions, on a phone, offline, with nothing sent anywhere | 22 h | **Defer** until a security reviewer has agreed |
| [4. Explained errors](#part-4-explained-errors) | An error message links to the page that explains it | 2.5 h per language | **Defer** until part 3 exists |
| [5. Assistant tools](#part-5-assistant-tools) | An AI assistant gets recorded results and a ready link. It cannot run code | 2 h | **Accept**, with the MCP server of Phase 2 |
| [6. A server that runs code](#part-6-a-server-that-runs-code) | Any language | 115 h and a rota | **Refuse**, with conditions for reopening |

Parts 1 and 2 are ordinary tooling. They contradict no non-goal and change no schema, so they need no RFC and
can go ahead as normal pull requests. **Parts 3 and 6 are exceptions to a non-goal, and today nobody can grant
one:** maintainers decide RFCs, and none has been named. That takes
[an ADR that does not exist yet](../docs/06-governance/03-roles.md#the-founding-exception).

## Motivation

A reader who finds a sample has two questions. Does this work in my version? What happens if I change it?

The first question has real answers. Three small programs, run for this RFC:

| Program | Python 3.10 | 3.11 | 3.12 to 3.14 |
|---|---|---|---|
| `print(f"{", ".join(names)}")` | `SyntaxError` | `SyntaxError` | `Asha, Ravi` |
| `import tomllib` | `ModuleNotFoundError` | works | works |
| `text.uper()` | `AttributeError` | `AttributeError` | the same, and "Did you mean: 'upper'?" |

The brief expected this comparison to have no competitor. It has: 3v4l.org does it for PHP, and Compiler
Explorer runs Python 3.5 to 3.15 side by side. Rust's documentation already gives every tested example a Run
link. No tool was found that ties version results to pages with sources and a verification date, across
languages. That is what parts 1 and 2 add.

**Demand is not proven.** Nothing is published, so there are no searches and no reader reports to count.

## Proposal

### Part 1: recorded results

`wefik verify:examples` runs each sample on the one version its `target` names. It gains the other supported
versions of that target, and the page states the outcome in one line:

> Same output on Node.js 22, 24 and 26.

> Works from Python 3.12. On 3.11: `SyntaxError: f-string: expecting '}'`

- All six samples on the seed pages would carry the first kind of line today. They were run for this RFC on
  Node.js 22, 24 and 26 and on Python 3.11 to 3.15. The 20 runs took 2 seconds.
- Only samples with `verify="run"` get a line. For the others CI checks the syntax and knows nothing about the
  output.
- The results are a build file of their own, with exact versions and the date. No schema changes, and the page
  needs no JavaScript. Unchanged samples are not run again, so that CI stays fast as pages are added.
- A nightly run covers new versions. A difference opens an issue with a proposed compatibility row, and a
  person decides whether it is true.
- **First step:** refresh `taxonomy/targets.yaml`. It lacks Python 3.15 and Node.js 26, and lists Python 3.10
  and Node.js 20 as supported. Both reached end of life in 2026.

### Part 2: Run links

A sample gets a link that carries its code. The link costs 0 KB of JavaScript, names who operates the
playground, is marked as leaving the site, and does not tell the playground which site the reader came from.

| Sample in | Opens | Versions chosen in the link | Start |
|---|---|---|---|
| Rust | play.rust-lang.org | stable, beta or nightly, and the edition | Now |
| JavaScript, TypeScript | typescriptlang.org/play | TypeScript version | Now |
| Python, C, C++, Go, Java, Kotlin, C#, Swift, Ruby and more: 67 of its 107 languages can run programs | Compiler Explorer | several at once | Once its team agrees. It lives on donations, and was broken into last week |

- A sample that needs Node.js gets no link, because the TypeScript playground has no Node.js.
- PHP, PostgreSQL, Dart, Scala and Haskell have playgrounds that store the code first, so a plain link cannot
  carry it. Their samples keep the line from part 1.

### Part 3: our own runner

Parts 1 and 2 leave a gap. On a screen 360 pixels wide, the most common phone width in India, Compiler
Explorer shows none of the results. No SQL playground was found that takes code from a plain link. None of the
three is made for beginners or for use offline, and two send the code to a server.

```
┌──────────────────────────────┐ 360 pixels
│ WEFIK Play      Python 3.14 ▾│
├──────────────────────────────┤
│ 1  names = ["Asha", "Ravi"]  │
│ 2  for name in names:        │
│ 3      print("Hi", name)     │
├──────────────────────────────┤
│ Output                       │
│ Hi Asha                      │
│ Hi Ravi                      │
├──────────────────────────────┤
│ Indent  ( )  [ ]  " "  :  =  │ keys a phone hides
│ [ Compare versions ] [ Run ] │ in reach of the thumb
└──────────────────────────────┘

Compare versions
  3.10, 3.11      SyntaxError: f-string: expecting '}'
  3.12 to 3.14    Asha, Ravi
```

No account, no saving, no advertising. The page says how large a download is before it starts: nothing for
JavaScript, 0.6 MB for SQL, 5 to 7 MB for each Python version. After that it works offline.

**How it is built**

- **A site of its own:** `play.wefik.in`. `dev.wefik.in/run/` cannot be isolated from the docs, because an
  origin is scheme, host and port, and a path is not part of it. That path can redirect.
- **A sealed worker.** The page holds the editor and the output. The code runs in a worker, inside a hidden
  frame that has no origin of its own and no network permission, not even to our server. The page hands it the
  runtime as bytes. A Python program sees Python and nothing of the browser.
- **A counter in every loop.** A script rewrites the Python and SQLite runtimes once, at build time, so that
  they look at the clock wherever they are. Some ordinary calls never look by themselves, and Safari's engine
  cannot end them from outside.
- **Output is text**, written by the page into its own live region. A screen reader never has to enter the frame.
- **Look and budget:** the tokens of the docs in both themes, meaning never by colour alone, the Tab key leaves
  the editor, and 200 KB compressed for the page without runtimes. The ADR settles the rest.

**Limits.** How each one works was tested in the engines of Chrome, Firefox and Safari.

| Against | Limit |
|---|---|
| An endless loop | 10 seconds. The browser ends a JavaScript program. The counter ends Python and SQL |
| A Python program that refuses to stop | One second later the counter ends it too |
| Memory | 256 MB for Python. **JavaScript's memory cannot be limited** |
| Output | 256 KB, counted by the page |
| Network, storage, other pages, further workers, compiled code brought along | None |
| Starting by itself | Never. A shared link fills the editor, and the reader presses Run |

**Shared links** carry the code after the `#`, a part of the address that browsers never send. The longest
sample on the seed pages makes a link of 956 characters. The format carries a version number and stays
readable for good. Nothing is stored, so there is nothing to retain, to leak or to be ordered to remove.

**The same samples as CI.** Of the six samples that CI runs today, four print the same in a browser. One needs
Node.js, and one prints an object, which browsers format differently. So CI runs every sample in the runner
too, and a page links to it only where the output is the same. When that changes, CI opens an issue. Readers'
browsers report nothing.

**Building starts when** the maintainers have accepted this part and a security reviewer who is not the owner
has agreed in writing. Nobody holds that role, and a public service that runs strangers' code does not launch
without one. Look for somebody who has built or attacked a sandbox for strangers' code and can
[show it](../docs/06-governance/03-roles.md#security-reviewer), as a volunteer or for a fee. The
[test harness](https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs/tree/spike/code-runner/spike/code-runner)
lets a candidate attack the design in the first hour.

**It goes public when** all of these are true:

1. The reviewer has signed a written review of the sandbox, the shared links, the origin of the runtimes and the
   script that changes them.
2. 20 pages with runnable samples are verified and published. At 1.5 hours a page that is 30 hours, more than
   the runner needs in a quarter.
3. On a real entry-level Android phone, Python prints its first result within 12 seconds of the download. The
   number is provisional, and the margin is thin: Python 3.14 needed 9.2 seconds with half a laptop processor,
   and 8 to 10 on a busy one. A real phone may miss it, in which case lighter Python versions ship first, or the
   threshold moves. JavaScript and SQL start in well under a second.
4. Somebody has used it with NVDA, TalkBack and VoiceOver, and at 360 pixels.
5. `tooling/runbooks/s1-execution-kill.md` is written and rehearsed, and `SECURITY.md` covers execution: who
   can switch it off, how fast, and where to report a harmful link.

**It freezes when** fewer than 15 pages were verified in a quarter: 15 pages take the 22 hours that the runner
takes. It then gains no language and no feature in the next quarter. CI counts this from `last_verified`.

**It can be removed** with one build flag. The docs do not depend on it, and a shared link still shows its code.

### Part 4: explained errors

Each explanation is a reference page about that exception, with sources and a verification date. The runner
links to it once it is published, and shows the plain message until then. It never generates an explanation.

Twenty pages for one language are 30 hours of verification. The benefit is uncertain: of four controlled
studies with novices, one found fewer repeated errors and three found no measurable gain.

### Part 5: assistant tools

Two tools join the read-only MCP server that [Phase 2](../docs/05-ai/01-machine-readable-contract.md) plans:

- `get_sample_results`: the output of a verified sample on each version, with its sources
- `make_run_link`: a link that opens code in a playground, for the user to press Run. The server receives the
  code, and neither stores nor logs it

**This is less than the brief asks for.** Its strongest lever for being recommended by assistants is a tool
that runs code. Such a tool needs part 6, or the user's own machine, where Pydantic gave up its Python server
because it found no safe way that was fast enough. What remains is what an assistant cannot do by itself:
verified output for several versions, with sources.

### Part 6: a server that runs code

The case against it is recent:

- **17 December 2026:** an attacker entered Compiler Explorer with a new kernel exploit and read most of its
  stored secrets. That team has run its service since 2012.
- **November 2026:** researchers escaped from gVisor's default configuration to the host.
- **2024:** Judge0, an open-source runner, had two escapes rated 10.0. It has had no release since the fix.

**Reopen it when** three named people can share a rota, a reviewer has experience with such a service, the
provider has a spending limit that stops execution, a forecast of runs exists, and readers ask for something
parts 2 and 3 cannot do.

## Principles and non-goals this touches

| Position | What this RFC does |
|---|---|
| Non-goal: [live code execution sandbox](../docs/00-vision/05-non-goals.md). "Security surface, cost surface, and an engineering effort that competes directly with the corpus for attention" | **Part 3 contradicts it.** Security and cost have changed: the code runs on the reader's device, sealed, at no cost per run. Attention has not changed |
| P5, playgrounds belong to a different project and "consume the attention the corpus needs" | **Part 3 strains it.** Its 22 hours are 15 pages that nobody verifies. The conditions for launch and freeze keep the pages first. They do not make the hours free |
| P3, "if it does not survive chunking, reconsider it" | Part 1 is text on the page. Part 3 does not survive chunking, so it stays outside the pages |
| `SECURITY.md`: "No user-generated content rendered" | Part 3 shows code that came with a link, as text only. That line has to change before launch |
| [Roadmap](../docs/08-roadmap/00-roadmap.md): interactive code execution is in no phase | Part 3 joins none. It starts and launches on its own conditions |
| `CLAUDE.md`: no product code for other properties in this repository | Part 3 lives here as its own package, because it shares the samples, the tokens and the tests |

Not touched: P4 and P6, [ADR-0004](../adr/0004-static-first-rendering.md) and
[ADR-0012](../adr/0012-content-page-script.md). P1 asks for the hours, which are [below](#maintenance-cost).

## How the parking condition is met

The non-goals park interactive examples until "a sandboxing approach exists with bounded cost and no reader
tracking". For part 3:

| Condition | Why it holds | How it was checked |
|---|---|---|
| **Bounded cost** | Every run uses the reader's processor. The site is static files, on an account without a payment method. **The ceiling is 0 dollars:** at a limit the site stops, and no bill arrives | Cloudflare serves static files free and unmetered |
| **No reader tracking** | The code cannot leave the device. The sandbox has no network, the link never sends its code, and there are no accounts | 26 ways out were tried from inside, in three engines. None reached a listening server. Without the policy, 11 or 12 did |

## Security

The [threat table](0004-evidence.md#threats) is with the evidence. What stays possible after all measures:

- Somebody who presses Run on a hostile link loses 10 seconds of processor time. A JavaScript program can also
  fill the memory until the tab crashes, as any web page can.
- A link can show misleading plain text under our name.
- A new browser bug, or a compromised official release of a runtime.

Five attacks succeeded while this RFC was written, and changed the design. A Python program stopped the clock
that its deadline used. A program brought a compiled loop along, which Safari's engine cannot end. A program
sent its output past the limit. `sum(range(10**11))`, a line any beginner might write, never looked at its
deadline. And on two Python versions a scheduled callback handed the program a way back to the browser. All five
are closed, and they are the reason why a second pair of eyes comes before a launch. The
[evidence](0004-evidence.md#attacks-on-the-limits) has each one and how it was found.

## Maintenance cost

Person-hours per quarter. An AI agent can write the code. These are the hours in which a person has to judge,
answer or sign. They are estimates, and the first quarter of parts 1 and 2 shows how good they are.

| Part | Activity | Hours |
|---|---|---|
| 1 | Judge differences between versions 3, new versions 2, broken nightly runs 1 | **6** |
| 2 | Repair links when a playground changes its format | **1** |
| 3 | Python builds and the counter in them 3, a new Python version once a year 2, SQLite 1, browser changes 3, editor 2, reports from readers 6, attack test on a real phone with a screen reader 4, kill-switch rehearsal 1 | **22** |
| 4 | 20 pages per language, verified again twice a year, 15 minutes each | **2.5** per language |
| 5 | Changes to the protocol, which had four revisions in 16 months | **2** |

- **Parts 1 and 2: 7 hours**, or 5 verified pages.
- **Parts 1 to 5 with three languages: 38.5 hours**, or 26 verified pages a quarter. Once: 40 hours to review
  part 3, and 30 hours per language for part 4.
- **One more language of our own: 5.5 hours.** Forty would take 220. Part 2 gives that breadth for 1 hour.
- **Part 6 with 40 languages: 115 hours.** Rebuilding images 19, one break per language and year 40, patching
  hosts 26, abuse 30. On top, somebody must be able to react within an hour, day and night.

**Money.** Parts 1 to 5 cost nothing per run. For part 6, 10,000 runs a day cost 13 to 266 dollars a month, and
an attacker who keeps 100 runs going costs 72 to 1,529 dollars a day. Of the providers checked, only one
describes a budget that stops the work ([prices](0004-evidence.md#what-a-server-would-cost)). The brief asks for
a forecast of runs in each phase. None is possible before pages are published.

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Do nothing** | Parts 1 and 2 cost 7 hours and answer a question the data already holds. For part 3, doing nothing is what happens until a reviewer agrees |
| Host LiveCodes, with 90 or more languages in the browser | No version comparison. It includes runtimes under the GPL, which `wefik licence check` blocks, and loads many parts from other companies' servers |
| Host Runno, with Python, Ruby, C, C++, PHP and SQLite in the browser | One version per language. It is the fallback if our own runner proves too much work |
| Real Node.js in the browser with WebContainers | Commercial use needs a paid licence |
| Compile C, C# or Haskell in the browser | Maintained builds exist, and the C compiler is 104 MB unpacked. Part 2 can serve these languages |

## Is there a smaller version?

Yes: **parts 1 and 2 alone**. Seven hours a quarter, no exception to a non-goal, no new site and no security
reviewer. They answer "does this work in my version" for every language CI can run, and give most samples a
Run link. They lack phones, offline use, privacy and SQL. If attention is the worry, take these two and stop.

## Migration

Authors change nothing. Pages, addresses and schemas stay as they are.

## Open questions

1. **Who are the two founding maintainers, and who is the security reviewer?** Part 3 waits for both.
2. **Does any site under `wefik.in` have a login?** Then the runner needs a registered domain of its own, at
   roughly 10 to 15 dollars a year. MDN, CodePen and GitHub separate strangers' code this way. Cookies can
   cross between subdomains, and a block list can hit a whole domain because of one address.
3. **Should JavaScript wait?** Its memory cannot be limited. The security reviewer decides.
4. **HTML and CSS with a preview** is what beginners will miss most. It shows a stranger's page under our name,
   so it needs its own domain and its own RFC.
5. **PHP and R:** their maintained browser runtimes are under the GPL. Should the licence policy allow a GPL
   runtime that is loaded separately and unmodified?
6. **A lawyer has to confirm** that storing nothing keeps the project outside the European definition of a
   hosting service and the Indian definition of an intermediary, as a plain reading suggests. Storing shared
   code would bring a deadline of three hours to remove content in India.
7. **The source registry was made for texts.** Four entries for software were added with `mode: A`, the closest
   fit. Should software have a mode of its own?

## How this proposal was tested

Six AI advisers with different briefs judged the options independently. All six put recorded results first and
refused the server, and all six made part 3 depend on a security reviewer. The strongest dissent: comparing
versions helps working developers more than beginners, and a project without a single published page should not
build a playground at all. Then five AI reviewers attacked this text, and two more rounds of reviewers attacked
the sandbox; between them they found three of the five holes above. None of this replaces a human reviewer, and
none of it replaces the discussion.
