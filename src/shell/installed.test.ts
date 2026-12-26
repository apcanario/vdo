// The name under the icon after installing. It is not the name on the page, and nothing that says which app it is may move with it.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { INSTALLED, NAME } from '../words.ts';

const read = (f: string) => readFileSync(f, 'utf8'), manifest = () => JSON.parse(read('public/manifest.webmanifest'));

test('the installed name is KS VDO, on the web and on Android', () => {
  expect(INSTALLED).toBe('KS VDO'); const m = manifest(); expect([m.name, m.short_name]).toEqual([INSTALLED, INSTALLED]);
  expect(JSON.parse(read('capacitor.config.json')).appName).toBe(INSTALLED);
  // the launcher shows the label of the activity, the settings of the phone show the one of the application
  const names = read('android/app/src/main/res/values/strings.xml'), android = read('android/app/src/main/AndroidManifest.xml');
  for (const [tag, key] of [['application', 'app_name'], ['activity', 'title_activity_main']]) { expect(android).toMatch(new RegExp(`<${tag}\\s[^>]*android:label="@string/${key}"`)); expect(names).toContain(`<string name="${key}">${INSTALLED}</string>`); }
});
test('it is the same app as before: a browser knows it by these, and the page keeps its name', () => {
  const m = manifest(); expect(m).not.toHaveProperty('id'); expect([m.start_url, m.scope]).toEqual(['./', './']); expect(NAME).toBe('vdo'); expect(read('index.html')).toContain(`<title>${NAME}</title>`);
});
test('the title in the store begins with it, and Google Play takes its length', () => {
  const [, used, title] = /\*\*App name\*\* \(30 at most, (\d+) used\)\s+```\n(.+)\n```/.exec(read('docs/play/listing.md'))!; expect(title.startsWith(`${INSTALLED}:`)).toBe(true); expect(title.length).toBeLessThanOrEqual(30); expect(title).toHaveLength(Number(used));
});
