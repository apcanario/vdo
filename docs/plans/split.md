# The whole run on GitHub, over eight machines (not taken)

Decided on 25 December 2026: no. It costs 50 to 55 machine minutes for each push, and a private account has 2,000 to 3,000 in a month for all its repos. It is here for a weekly run (`backlog/10-whole-run-weekly.md`) or for a public repo.
The seconds are an estimate for the head with four themes (db34deb, 191 page tests); each run prints the measured ones.

`.agent/gate.toml`, in `[smoke]`:
```toml
parts = ["page-1", "page-2", "page-3", "page-4", "page-5", "page-6", "page-alone-1", "page-alone-2", "release"]
timeout_minutes = 15
```
and before `[seed]`:
```toml
[split]
on = true

[split.seconds]
page-1 = 320
page-2 = 260
page-3 = 500
page-4 = 320
page-5 = 400
page-6 = 400
page-alone-1 = 300
page-alone-2 = 300
unit = 10
```
Then `python3 node_modules/toolkit/guard/install.py .` writes `.github/workflows/gate.yml` with three jobs, and `.agent/guard.lock`. All three files are guarded.
The gate sets `GATE_TIER=small`, so the scripts have to set it back:
```json
"page-1": "npm run build && GATE_TIER=full playwright test --workers=2 --grep-invert @alone --shard=1/6",
"page-alone-1": "npm run build && GATE_TIER=full playwright test --workers=1 --grep @alone --shard=1/2 && node scripts/release/pwa.mjs dist"
```
and so on to 6 and to 2. The three speed tests at 18 ms cannot be green there.

Since VD-20 the short run is in six parts, with scripts of the same names (`page-1` to `page-4`, `page-alone-1`, `page-alone-2`) and shards of 4 and 2. This plan for the whole run would change them.
