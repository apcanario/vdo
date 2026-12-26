---
id: 13-split-the-gate
type: code
size: S
state: waiting
blocked_by: []
touches: .agent/gate.toml, .github/workflows/gate.yml, .agent/guard.lock, package.json
needs_pedro: say yes to the installer writing .github/workflows/gate.yml and .agent/guard.lock
place: C-cloud
model:
done_when: the check gate runs the page tests on six machines, is red when one is red, and takes under 5 minutes
claim:
---

# VD-20: the page tests of the gate over more than one machine
The one page part took 405 to 554 s of the 600 s that it has, and ran into the limit twice with no fault in the change. It is now six parts: `page-1` to `page-4`, and `page-alone-1` and `page-alone-2` for the tests that must be alone. 116 tests before, 116 after, each in one part; `tests/split.test.mjs` looks at it in each run of the unit tests; a change of `.agent/gate.toml` alone starts none on GitHub. The limit of a part is 600 s as before.
Open: the parts still run one after the other on one machine, until `python3 node_modules/toolkit/guard/install.py .` has written the workflow with three jobs. A session may not write that file by itself. The seconds in `[split.seconds]` are measured on GitHub.

## For Pedro
Device: any
App: the session that works on VD-20
Button: Send
Paste:
```
Yes: on the branch sprint/VD-20 run python3 node_modules/toolkit/guard/install.py . and commit .github/workflows/gate.yml and .agent/guard.lock as it writes them.
```
You see: a new commit in the pull request, and the jobs gate plan, gate part 1 to 6 and gate
Minutes: 2
