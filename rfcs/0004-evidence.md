# Evidence for RFC-0004

What [RFC-0004](0004-code-execution.md) rests on: measurements made for it, facts read at their source, and
the claims in the [brief](../briefs/01-code-execution-platform.md) that did not hold.

**How it was measured.** On 2026-12-24, on a laptop (Intel Core i5-10500, Linux), in Playwright 1.66.1's
builds of Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2. **No phone and no real Safari was tested.**
WebKit is Safari's engine, and Playwright builds it for Linux. The harness is throwaway code on the branch
[`spike/code-runner`](https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs/tree/spike/code-runner/spike/code-runner),
which is never to be merged. Anybody with Docker can run it again.

## Contents

- [What the brief says, and what is true](#what-the-brief-says-and-what-is-true)
- [Measurements](#measurements)
- [Threats](#threats)
- [What a server would cost](#what-a-server-would-cost)
- [Facts read at their source](#facts-read-at-their-source)
- [Not verified](#not-verified)

## What the brief says, and what is true

| The brief | What was found |
|---|---|
| "Nobody has this", about comparing versions | 3v4l.org does it for PHP, on more than 500 versions. Compiler Explorer runs Python 3.5 to 3.15 in panes side by side. A link of 596 characters opened it with a sample and five versions. Neither groups results for Python, and Compiler Explorer shows none of them on a screen 360 pixels wide |
| No competitor can guarantee that a sample in the docs is one CI ran | Rust's documentation tests its examples and gives each a Run link with the code in the address. Go tests its examples and runs them on pkg.go.dev |
| The runner and CI share one path | Not by themselves. Four of the six runnable samples on the seed pages print the same in a browser. The path has to be built: CI must run them there too |
| `dev.wefik.in/run/` on its own origin | Not possible. An origin is scheme, host and port |
| Stages 2 to 6 need no server, the MCP server among them | True only for tools that do not execute code |
| Node 18, 20, 22 and 24 in the matrix | Not in a browser: WebContainers needs a licence for commercial use. In CI, yes. Node.js 18 and 20 have reached end of life |
| PostgreSQL 14 to 17 in the matrix | Not in a browser: PGlite offers one version at a time. In CI, yes |
| A login wall is the biggest reason a learner leaves | No study was found that shows it |
| Explained errors are the highest-value feature for learners | The evidence is mixed. One of four controlled studies found an effect |
| `llms.txt` helps assistants recommend a site | No effect was found. 97 percent of these files got no request in May 2026 |
| `rfcs/0003`, `adr/0010` and the five gates in `HANDOFF.md` | The numbers were taken, and pull request 5 removed that file. The gates are `wefik` commands now |

## Measurements

### The sandbox

A page starts a frame with `sandbox="allow-scripts"`, written into the page itself. The frame starts a worker
from a `blob:` address, and the stranger's code runs there. The policy of the frame:

```
default-src 'none'; script-src 'sha256-…' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none';
form-action 'none'; base-uri 'none'
```

A second server played the attacker and wrote down every connection. The code tried 26 ways out: `fetch` in
three forms and to our own site, `XMLHttpRequest`, `WebSocket`, `WebSocketStream`, `WebTransport`,
`EventSource`, `importScripts`, `import()`, a worker by address, a `blob:` and a `data:` worker that fetch, a
shared worker, a font, `sendBeacon`, WebRTC, IndexedDB, cache storage, private files, cookies,
`BroadcastChannel`, a service worker, a notification and web locks.

| | Chromium | Firefox | WebKit |
|---|---|---|---|
| Connections at the attacker, with the policy | 0 | 0 | 0 |
| Kinds of connection without the policy, as a control | 12 | 11 | 11 |
| `document.cookie`, both storages, IndexedDB, caches, service workers, the parent page | refused | refused | refused |
| Python using the browser's `fetch`, `eval` and `WebSocket`, and `urllib`, before it lost the browser | 0 connections | 0 | 0 |

`BroadcastChannel` and `Notification` can be created. The site heard nothing on the channel, and no
notification appeared.

### Stopping a program

How long a processor stayed busy after `worker.terminate()`:

| Program | Chromium | Firefox | WebKit |
|---|---|---|---|
| A loop in JavaScript | 2.0 s | at once | at once |
| A loop in Python, or an endless SQL query | 2.0 s | at once | **longer than 9 s, when the test ended** |
| 40 busy workers that a program started | 2.2 s | 0.3 s | **longer than 9 s** |

The 2 seconds are a constant in Chromium's source. WebKit closed
[bug 289686](https://bugs.webkit.org/show_bug.cgi?id=289686) in August 2026 with a fix for programs that wait.
A program that keeps computing still ran on in the version tested here.

What works in all three engines:

- **Python** reads a deadline through the interrupt check it already has. No shared memory is needed, although
  Pyodide's documentation asks for it. A loop ended 0.1 seconds after its deadline.
- **A Python program that catches every interruption** ended one second later, when its memory was overwritten.
- **SQL** ends through SQLite's progress handler.
- **Workers** are taken away before a program starts. JavaScript and Python could not get them back.

### Attacks on the limits

Two attacks worked on the first version of the sandbox, in Safari's engine, and changed the design:

| Attack | First version | Now, in all three engines |
|---|---|---|
| Python stops the clock that its own deadline reads | The deadline never came | The clock is taken before the program starts, and Python cannot reach the browser |
| A program brings a small WebAssembly loop of its own | Still running 6 seconds after it was stopped | The browser's policy refuses WebAssembly to JavaScript. Python has no way to load it |

Python programs lose Pyodide's `js` module, which lets Python control the browser. `asyncio`, `json`, `re` and
the sample of the seed page work without it, on Python 3.10, 3.12 and 3.14.

### Memory and output

| Program | Result in all three engines |
|---|---|
| Python filling memory, limit 256 MB | `MemoryError` after 224 MB, and the program goes on |
| The same, after trying to remove the limit | `MemoryError` at once |
| JavaScript filling memory | Took 960 MB. No limit is possible |
| Endless `print` in Python | Stopped at 256 KB, after 0.15 to 0.24 s |

The usual way to limit WebAssembly memory, a maximum at creation, had no effect on these builds. The limit
has to sit on the method through which memory grows.

### Runtimes

| Runtime | Unpacked | gzip | Brotli 11 | Start in Chromium, Firefox, WebKit |
|---|---|---|---|---|
| Python 3.10.2, Pyodide 0.22.1 | 14.3 MB | 6.2 MB | 4.9 MB | 1.0, 1.2, 0.8 s |
| Python 3.11.3, Pyodide 0.25.1 | 12.6 MB | 5.5 MB | 4.6 MB | 1.3, 1.4, 1.1 s |
| Python 3.12.7, Pyodide 0.27.8 | 13.9 MB | 5.8 MB | 4.8 MB | 1.4, 1.6, 1.3 s |
| Python 3.13.2, Pyodide 0.29.5 | 12.3 MB | 5.5 MB | 4.7 MB | 1.4, 1.6, 1.4 s |
| Python 3.14.2, Pyodide 314.0.8 | 13.5 MB | 6.4 MB | 5.5 MB | 1.7, 1.8, 1.6 s |
| SQLite 3.55.0 | 1.6 MB | 0.6 MB | 0.5 MB | 0.04 s in each |
| MicroPython 1.29.0, not used | 0.6 MB | 0.2 MB | 0.2 MB | not measured |

- Start times are the median of three runs, without the download.
- With half a processor, Chromium needed 4.1 s for Python 3.10, 6.5 s for 3.12 and 9.2 s for 3.14.
- Every file is below Cloudflare's limit of 25 MiB.
- The browser's Pythons are older patch releases: 3.14.2, while 3.14.11 is current. Python 3.15 is missing.
  The last three versions reached a stable Pyodide 8 to 9 months after their release.

### Offline

With the server stopped, a sandbox page that comes from the server failed in all three engines, because a
service worker does not serve a frame without an origin. A sandbox written into the page worked in all three,
for SQL and for Python 3.14, also after a reload.

### The samples of the seed pages

| Sample | In the browser |
|---|---|
| `cache-control-semantics`, a private cache | Same output |
| `cache-headers-for-static-assets`, `server.mjs` | Cannot run: it needs `node:crypto` and a web server |
| `sum-an-array` | Same output |
| `reduce`, sum with an initial value | Same output |
| `reduce`, group by a key | Prints an object. Browsers and Node.js format it differently |
| `counting-with-counter`, `count.py` | Same output on all five Python versions |

Their links are 148 to 956 characters long, compressed. Without compression, the longest has 2,108.

### The same samples on every supported version

In the official Alpine images, without network: Node.js 22, 24 and 26 for the five JavaScript samples, and
Python 3.11 to 3.15 for the Python one. All 20 runs printed what the page shows, in 2 seconds together.

### On a phone

At 360 by 740 pixels, in Chrome with a phone's settings:

- **Compiler Explorer**, opened by a link with five Python versions: the code is shown, and none of the results.
  On a desktop all five appear.
- **TypeScript's playground**, opened by a link with JavaScript: the code and a Run button are shown. The panel
  with the output is closed.

### Fonts

JetBrains Mono has a dot in its zero by default, and tells `1`, `l` and `I` apart. Its ligatures are on by
default. The Latin subset that Fontsource publishes is 40 KB for all weights.

## Threats

For part 3, our own runner.

| Attack | What stops it | What is left |
|---|---|---|
| A link with hostile code | It never runs by itself. Time, memory and output are limited | A visitor who presses Run loses 10 seconds of processor time. JavaScript can fill the memory until the tab crashes, as on any web page |
| Stealing cookies or storage of our sites | The code has no origin, so it has none of either | A new browser bug |
| Using visitors as a proxy, a miner or a botnet | No network. A result cannot be sent | Nothing found |
| Outliving the run | Deadlines read a clock taken before the program starts. No program can start workers or bring compiled code | A new browser bug |
| Script injection through a shared link | Code and output are shown as text, never as HTML. Addresses in the output are not made clickable | A mistake in our own page. Its policy allows one inline script, by hash, and no `eval` |
| Forged messages from the sandbox to the page | The page treats every message as text from a stranger, and counts the output itself | A mistake in our own page |
| Misleading text under our name | Plain text only, a report address, and a list of refused links by hash | The hash stops one exact text. A lie in plain text stays possible |
| A manipulated runtime | Pinned versions, checked against a hash in CI and again before use. No third-party servers | A compromised official release |
| Reading memory of other pages (Spectre) | This site holds no secrets | Other sites under the same domain, if they have a login |
| An offline copy with a known hole | The page asks for a switch-off file first, whenever it is online | A reader who stays offline |

## What a server would cost

One run of 5 seconds with 1 processor and 512 MB, at list prices of 24 December 2026:

| Provider | One run | 10,000 runs a day, per month | An attacker in 24 hours, 20 runs at once | 100 at once |
|---|---|---|---|---|
| AWS Lambda | 0.0042 cents | $13 | $14 | $72 |
| Cloudflare Containers, standard-2 | 0.0175 cents | $53 | $60 | $302 |
| Vercel Sandbox | 0.0885 cents | $266 | $306 | $1,529 |

Vercel bills memory for at least a minute, which makes short runs expensive. Modal, not priced here, calls its
[workspace budget](https://modal.com/docs/guide/budgets) a hard cap. The three in the table do not promise one.

## Facts read at their source

| Fact | Source |
|---|---|
| Compiler Explorer was entered on 17 December 2026 with a new kernel exploit. The attacker read most stored secrets and came back on the 18th and 19th | [Post-mortem](https://www.patreon.com/mattgodbolt/posts/postmortem-on-12-178783593) |
| Compiler Explorer runs 11 versions of CPython, 3.5 to 3.15, and can run programs in 67 of its 107 languages | [Its public API](https://godbolt.org/api/compilers) |
| A link can carry code and several compilers | [Compiler Explorer's API](https://github.com/compiler-explorer/compiler-explorer/blob/main/docs/API.md) |
| Rust's Playground takes `code`, `version` and `edition` from a link. TypeScript's takes compressed code after `#code/` | [Rust](https://github.com/rust-lang/rust-playground/blob/master/ui/frontend/Router.tsx), [TypeScript](https://www.typescriptlang.org/_playground-handbook/url-structure.html) |
| rustdoc runs documentation examples as tests. Go compiles and can run examples as part of the tests | [Rust](https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html), [Go](https://go.dev/blog/examples) |
| gVisor: four flaws in a chain led to the host in the default configuration. Fixed up to release 20261130.0 | [Report](https://thehackernews.com/2026/12/researchers-chain-four-gvisor-flaws-to.html), a news article |
| Judge0: CVE-2024-28185 and CVE-2024-28189, both rated 10.0. The last release is 1.13.1 of April 2024 | [NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-28185), [releases](https://github.com/judge0/judge0/releases) |
| Pydantic archived `mcp-run-python`. Its README says that Python in Pyodide cannot be run safely with acceptable delay | [README](https://github.com/pydantic/mcp-run-python) |
| Prices for one second of processor and memory | [AWS](https://aws.amazon.com/lambda/pricing/), [Cloudflare](https://developers.cloudflare.com/containers/platform/pricing/), [Vercel](https://vercel.com/docs/sandbox/pricing) |
| Cloudflare: static files are free and unmetered, 25 MiB per file. The free Workers plan answers with error 1027 after 100,000 requests a day. For new sites Cloudflare now recommends Workers over Pages | [Limits of Pages](https://developers.cloudflare.com/pages/platform/limits/), [of Workers](https://developers.cloudflare.com/workers/platform/limits/) |
| The part after `#` is not sent in a request or in `Referer` | [RFC 9110, sections 7.1 and 10.1.3](https://www.rfc-editor.org/rfc/rfc9110.html) |
| A frame with an opaque origin has no service worker | [Service Workers](https://www.w3.org/TR/service-workers/) |
| WebRTC's `RTCPeerConnection` exists only in a window, not in a worker | [WebRTC](https://www.w3.org/TR/webrtc/) |
| Python 3.15 was released on 2026-10-09. Python 3.10 ended on 2026-10-01 | [Python's developer guide](https://devguide.python.org/versions/) |
| Node.js 20 ended on 2026-04-30. Versions 22, 24 and 26 are supported | [Node.js release schedule](https://github.com/nodejs/Release) |
| Licences: Pyodide MPL-2.0, SQLite public domain with an Apache-2.0 wrapper, CodeMirror MIT, JetBrains Mono OFL-1.1 without a reserved name | [Pyodide](https://github.com/pyodide/pyodide/blob/314.0.8/LICENSE), [SQLite](https://sqlite.org/copyright.html), [CodeMirror](https://github.com/codemirror/view/blob/main/LICENSE), [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono/blob/master/OFL.txt) |
| PHP for the browser from WordPress Playground: seven versions, GPL-2.0-or-later | [npm](https://www.npmjs.com/package/@php-wasm/web) |
| The European Digital Services Act defines hosting as storing information at a recipient's request, in Article 3(g)(iii) | [Regulation 2022/2065](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32022R2065) |
| India: content must be removed within 3 hours of an order since 20 February 2026 | [IT Rules as amended](https://www.meity.gov.in/static/uploads/2026/02/550681ab908f8afb135b0ad42816a1c9.pdf) |
| Google Safe Browsing also looks up the registrable domain of an address | [URLs and hashing](https://developers.google.com/safe-browsing/reference/URLs.and.Hashing) |
| Syntax highlighting did not help 390 beginners understand code | [Hannebauer and others, 2018](https://link.springer.com/article/10.1007/s10664-017-9579-0) |
| Explained error messages: no effect in 2014, fewer repeated errors in 2016, inconclusive and no measurable gain in two studies of 2017 | [Denny](https://doi.org/10.1145/2591708.2591748), [Becker](https://researchrepository.ucd.ie/entities/publication/d4b1c9ce-e7ff-48e7-b9b9-f0ebe0c15e8e), [survey of 2019](https://iticse19-wg10.github.io) |
| `llms.txt`: of the sites in Ahrefs' data that have one, 97 percent saw no request for it in May 2026 | [Ahrefs](https://ahrefs.com/blog/llmstxt-study/) |
| 360 pixels is the most common phone width in India. Phones are 66 to 84 percent of traffic, depending on the measure | [StatCounter](https://gs.statcounter.com/screen-resolution-stats/mobile/india) |

## Not verified

- **Speed on a real phone.** Half a laptop processor is a guess at one.
- **Real Safari,** on a Mac or an iPhone, and how much memory it allows a tab. Reports speak of about 300 MB.
- **A screen reader.** Nobody has used one with this design.
- **The hours.** They are estimates by the author, not measurements.
- **Whether readers want version comparison.** No data exists.
- **The law.** The two definitions were read, not interpreted by a lawyer.
- **The gVisor escape** was read in the press and in security notes, not in an advisory by gVisor.
- **Whether Compiler Explorer agrees** to links from many pages. Nobody has asked.
