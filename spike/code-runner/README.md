# Harness for the measurements in RFC-0004

**Throwaway. Never merge this branch.** It is not product code. It exists so that a reviewer can repeat what
[RFC-0004's evidence](https://github.com/WEFIK-INTERNATIONAL/Dev-Wefik-Docs/blob/claude/rfc-code-execution/rfcs/0004-evidence.md)
claims, and attack the sandbox further.

It needs Docker and Node.js. The first run downloads about 90 MB from the npm registry: five Pyodide releases and
SQLite's WebAssembly build. Install scripts are off, and the containers see only this folder.

| Command | What it shows |
|---|---|
| `./run.sh final.mjs webkit` | The whole design: five Pythons, SQL, JavaScript, and 26 ways out, under the strictest policy |
| `./run.sh isolate.mjs firefox` | The same ways out with the policy, and without it as a control |
| `./run.sh stop.mjs webkit` | How long a stopped program keeps a processor busy |
| `./run.sh cooperative.mjs webkit` | A runtime that stops itself, against a program that refuses |
| `./run.sh limits.mjs webkit` | Attacks on the limits: a frozen clock, and programs that bring their own WebAssembly loop |
| `./run.sh leftovers.mjs webkit` | What Python can still find of the browser, and WebAssembly for JavaScript refused by policy alone |
| `./run.sh forge.mjs webkit` | Output is counted by the frame and by the page, so forged messages do not pass |
| `./run.sh workers.mjs webkit` | A program cannot start workers, which would outlive it in Safari's engine |
| `./run.sh memory.mjs chromium` | The memory limit |
| `./run.sh offline.mjs firefox` | The server is stopped for real. What still works? |
| `./run.sh corpus.mjs chromium` | The samples of the seed pages, compared with the output the pages show |
| `./run.sh compare.mjs chromium` | Six small programs on five Python versions |
| `CPUS=0.5 ./run.sh measure.mjs chromium python 1` | Start times with half a processor |

Replace the engine with `chromium`, `firefox` or `webkit`. `server.mjs` serves the page on port 4801 and plays the
attacker on port 4802, where it writes down every connection. `escape.js.txt` holds the ways out. Add yours there.
