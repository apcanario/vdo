// The files of the Android project that say the same thing as another file, and what may not come into them.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const read = (f: string) => readFileSync(f, 'utf8'), app = (f: string) => read(`android/app/${f}`), all = (t: string, r: RegExp) => [...t.matchAll(r)].map(m => m[1]);

test('one package name, in each place where Android and the plugins read it', () => {
  const id = JSON.parse(read('capacitor.config.json')).appId, gradle = app('build.gradle'), names = app('src/main/res/values/strings.xml'); expect(id).toBe('com.apcanario.vdo');
  expect(gradle).toContain(`namespace = "${id}"`); expect(gradle).toContain(`applicationId "${id}"`); expect(names).toContain(`name="package_name">${id}<`); for (const f of ['MainActivity', 'OutPlugin', 'DisplayPlugin']) expect(app(`src/main/java/${id.replaceAll('.', '/')}/${f}.java`)).toContain(`package ${id};`);
});
test('the version comes from package.json, and Play gets the target that it asks for', () => { expect(app('build.gradle')).toMatch(/versionName webVersion\n/); expect(read('android/variables.gradle')).toMatch(/targetSdkVersion = 36\n/); });
test('the rights: the microphone, that no device has to have, and no backup', () => {
  const m = app('src/main/AndroidManifest.xml'); expect(all(m, /<uses-permission android:name="android\.permission\.(\w+)"/g).sort()).toEqual(['INTERNET', 'MODIFY_AUDIO_SETTINGS', 'RECORD_AUDIO']);
  expect(m).toContain('<uses-feature android:name="android.hardware.microphone" android:required="false" />'); expect(m).toContain('android:allowBackup="false"');
});
test('the launcher icons are the icon of the page', () => {
  const svg = read('public/icon.svg'), letters = all(svg, / d="([^"]+)"/g), [ground, ink, dot] = all(svg, /fill="([^"]+)"/g), paths = (t: string) => all(t, /pathData="([^"]+)"/g), colours = (t: string) => all(t, /fillColor="([^"]+)"/g); expect(letters).toHaveLength(1);
  for (const [f, two] of [['foreground', [ink, dot]], ['monochrome', ['#fff', '#fff']]] as const) { const t = app(`src/main/res/drawable/ic_launcher_${f}.xml`); expect(paths(t), f).toEqual([letters[0], expect.stringMatching(/^M36 78a5\.5 /)]); expect(colours(t), f).toEqual(two); } expect(app('src/main/res/values/ic_launcher_background.xml')).toContain(`>${ground}<`);
  for (const f of ['ic_launcher', 'ic_launcher_round']) { const t = app(`src/main/res/mipmap-anydpi/${f}.xml`); expect(paths(t).slice(1), f).toEqual([letters[0], expect.stringMatching(/^M36 78a5\.5 /)]); expect(colours(t), f).toEqual([ground, ink, dot]); }
});
test('both sides of the TV have the same names', () => {
  const page = read('src/play/display.ts'), java = app('src/main/java/com/apcanario/vdo/DisplayPlugin.java'); expect(java).toContain('NAME = "VdoDisplay"');
  for (const f of ['onVdoDisplay', 'onVdoDisplayMessage']) { expect(page).toContain(`w.${f} =`); expect(java).toContain(`"${f}"`); }
  for (const f of all(/interface Bridge \{([^}]+)\}/.exec(page)![1], /(\w+)\(/g)) expect(java, f).toMatch(new RegExp(`@JavascriptInterface\\s+public \\w+ ${f}\\(`));
});
