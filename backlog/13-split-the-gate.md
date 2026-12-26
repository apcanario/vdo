---
id: 13-split-the-gate
type: code
size: S
state: done
blocked_by: []
touches: .agent/gate.toml, .github/workflows/gate.yml, .agent/guard.lock, package.json
needs_pedro:
place: C-cloud
model:
done_when: the check gate runs the page tests on six machines, is red when one is red, and takes under 5 minutes
claim:
---

# VD-20: the page tests of the gate over more than one machine
The one page part took 405 to 554 s of the 600 s that it has, and ran into the limit twice with no fault in the change. It is now six parts: `page-1` to `page-4`, and `page-alone-1` and `page-alone-2` for the tests that must be alone. 116 tests before, 116 after, each in one part; `tests/split.test.mjs` looks at it in each run of the unit tests; a change of `.agent/gate.toml` alone starts none on GitHub. The limit of a part is 600 s as before.
The installer of the toolkit wrote the workflow with three jobs. First run on six machines: the whole check 219 s, green, against 430 to 485 s on one machine with the same six parts; the longest part 129 s. That is one run. Open: a pull request that changes `.agent/gate.toml` alone starts no test, because `.agent/**` counts as docs there; it could drop a part and stay green.
