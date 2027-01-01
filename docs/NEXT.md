29-second-pinch: DONE
Ran in: X-cloud, Grok
Did: With Hold on, a second pinch in Play keeps the zoom until the fingers move. The wheel of a mouse does the same.
Evidence: `npx vitest run src/play/play.test.ts` before the fix -> the new test failed (1.466 became 1.438); after it, 53 play and loop tests passed; `python3 .agent/gate.py run --base origin/main` -> passed
Not verified: a real phone, a real mouse wheel
Rulings: Taking vdo/29 from `--next grok`; `docs/NEXT.md` named 34, the Grok list wins
For Pedro: a pull request to merge
NEXT: measure the flashes of the page on the TV, which begins black (`backlog/34-black-on-the-tv.md`), then those of a wild bar that stops and comes back (`backlog/37-hold-right-after-a-hold.md`)
Where: C-cloud | Model: any | Other place: X-cloud, Grok
Paste:
  Measure the flashes of the page on the TV (`backlog/34-black-on-the-tv.md`).
Notes:
