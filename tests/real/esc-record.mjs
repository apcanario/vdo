// What the real esc plays, written down once for each commit that the suite takes:  node tests/real/esc-record.mjs <folder of a clone of esc>
// It opens the app's own page at the commit of apps/lock.json, presses its own buttons and writes tests/real/esc-notes.json. The test in
// tests/page/esc.mjs lays the notes of the suite beside it. After `node tools/apps.mjs take esc`: a new clone, and run it again.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { CASES, ear, SECONDS, sums } from './ear.mjs';
import { serve } from './serve.mjs';

const dir = process.argv[2], want = JSON.parse(readFileSync('apps/lock.json', 'utf8')).apps.esc.commit, commit = execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (commit !== want) throw new Error(`the clone is at ${commit}, the lock at ${want}`);
const site = await serve(dir), exe = process.env.VERIFY_CHROMIUM, browser = await chromium.launch(exe ? { executablePath: exe } : {});
const pace = (page, v) => page.evaluate(v => { const i = document.querySelector('#rate'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, v), mood = (page, m) => page.evaluate(m => document.querySelector(`#moods [data-mood=${m}]`).click(), m);
const out = await Promise.all(CASES.map(async c => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await context.newPage(); await ear(page); await page.goto(site.origin, { waitUntil: 'load' }); await page.waitForSelector('#moods [data-mood=calm]');
  await mood(page, c.mood); await pace(page, c.pace); if (c.breath) { await page.click('#mode [data-mode=breathe]'); await page.evaluate(b => document.querySelector(`#needs [data-need=${b}]`).click(), c.breath); } else await page.click('#go');
  await page.waitForFunction(() => globalThis.ear.timers.size); const a = await page.evaluate(s => ear.go(s), SECONDS / 2); if (c.then) { await mood(page, c.then.mood); await pace(page, c.then.pace); }
  const notes = [...a, ...await page.evaluate(s => ear.go(s), SECONDS / 2)]; await context.close(); return { ...c, notes: sums(notes) };
}));
await browser.close(); site.close();
writeFileSync('tests/real/esc-notes.json', JSON.stringify({ commit, cases: out }).replaceAll('{"mood', '\n{"mood') + '\n');
console.log(out.map(c => `${c.mood} ${c.pace} ${c.breath ?? ''}: ${c.notes.reduce((n, x) => n + parseInt(x), 0)} voices`).join('\n'));
