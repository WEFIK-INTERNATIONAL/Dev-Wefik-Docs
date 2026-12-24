# Harness for the measurements in RFC-0004

**Throwaway. Never merge this branch.** It is not product code. It exists so that a reviewer can repeat what
[RFC-0004's evidence](https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs/blob/claude/rfc-code-execution/rfcs/0004-evidence.md)
claims, and attack the sandbox further.

It needs Docker and Node.js. The first run downloads about 90 MB from the npm registry: five Pyodide releases and
SQLite's WebAssembly build. Install scripts are off, and the containers see only this folder.

`meter.mjs` rewrites the six runtimes: every turn of a loop and every call of a function counts, and now and then
reads a clock. After the deadline that clock throws, so a program ends wherever it is. The tests use these files
unless they say `plain`.

| Command | What it shows |
|---|---|
| `./run.sh final.mjs webkit` | The whole design: five Pythons, SQL, JavaScript, and 26 ways out, under the strictest policy |
| `./run.sh isolate.mjs firefox` | The same ways out with the policy, and without it as a control |
| `./run.sh stop.mjs webkit` | How long a stopped program keeps a processor busy |
| `./run.sh cooperative.mjs webkit` | A runtime that stops itself, against a program that refuses |
| `./run.sh compiled.mjs webkit python` | Programs that stay inside one compiled function, such as `sum(range(10**11))`. Also `sql` and `javascript` |
| `./run.sh compiled.mjs webkit 'sum(range' py314 plain` | The same with the official runtime, as a control: nothing ends it |
| `./run.sh reach.mjs webkit` | Whether Python can get the browser back through objects Pyodide hands it. On five versions it could not |
| `./run.sh outside.mjs chromium` | Memory a program takes outside the limit: files, a long value, a line with no end. Each is capped |
| `./run.sh asyncio.mjs webkit` | `asyncio.run()` fails in Pyodide in the browser; top-level `await` is the form that works |
| `./run.sh limits.mjs webkit` | Attacks on the limits: a frozen clock, and programs that bring their own WebAssembly loop |
| `./run.sh leftovers.mjs webkit` | What Python can still find of the browser, and WebAssembly for JavaScript refused by policy alone |
| `./run.sh forge.mjs webkit` | Output is counted by the frame and by the page, so forged messages do not pass |
| `./run.sh workers.mjs webkit` | A program cannot start workers, which would outlive it in Safari's engine |
| `./run.sh memory.mjs chromium` | The memory limit |
| `./run.sh offline.mjs firefox` | The server is stopped for real. What still works? |
| `./run.sh corpus.mjs chromium` | The samples of the seed pages, compared with the output the pages show |
| `./run.sh compare.mjs chromium` | Six small programs on five Python versions |
| `CPUS=0.5 ./run.sh measure.mjs chromium python 1` | Start times with half a processor |
| `node cost.mjs py314 metered` | What the counter costs in speed. `plain` instead of `metered` for the official runtime. No Docker |

Replace the engine with `chromium`, `firefox` or `webkit`. `server.mjs` serves the page on port 4801 and plays the
attacker on port 4802, where it writes down every connection. `escape.js.txt` holds the ways out. Add yours there.
