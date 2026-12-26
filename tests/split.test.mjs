// The check `gate` runs the page tests in parts, on more than one machine. Together the parts are `npm run page`: nothing is lost, nothing runs twice.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const gate = readFileSync('.agent/gate.toml', 'utf8');
const parts = [...gate.match(/^parts = \[(.*)\]$/m)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]).filter(p => p !== 'release');
/** What the scripts run, with the shards of one command as one whole; a shard that is missing or there twice is an error. */
const whole = names => {
  const shards = new Map(), rest = [];
  for (const name of names) for (const step of scripts[name].split(' && ')) {
    const m = step.match(/^(playwright test .*) --shard=(\d+)\/(\d+)$/);
    if (!m) { if (step !== 'npm run build') rest.push(step); continue; }
    const key = `${m[1]} of ${m[3]}`; shards.set(key, [...(shards.get(key) ?? []), +m[2]]);
  }
  for (const [key, got] of shards) { const [cmd, of] = key.split(' of '); expect(got.sort((a, b) => a - b), key).toEqual(Array.from({ length: +of }, (_, i) => i + 1)); rest.push(cmd); }
  return rest.sort();
};
test('the parts of the gate are the whole of `npm run page`, each shard once', () => expect(whole(parts)).toEqual(whole(['page'])));
test('no part is left out of the row gate', () => { expect(gate).not.toMatch(/^full_only/m); expect(gate).toMatch(/^\[quarantine\]\nparts = \[\]$/m); });
test('each part makes its own build: it can be alone on a machine', () => { for (const p of parts) expect(scripts[p]).toMatch(/^npm run build && /); });
test('the test sees a shard that is lost and one that is there twice', () => {
  expect(() => whole(parts.slice(1))).toThrow();
  expect(() => whole([...parts, parts[0]])).toThrow();
});
