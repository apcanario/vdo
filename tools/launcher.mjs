// What tools/icons.mjs does not make from public/icon.svg: the round form (web and Android) and the store icon. `npm run icons` runs both.
// The square form is the drawing as it is. The round form, for launchers that cut a shape, is the drawing at 80 %, with its middle in the middle.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url), at = f => fileURLToPath(new URL(f, root)), ROUND = .8, X = 48, Y = 57;
/** Only the middle circle of 66 of 108 dp is safe in every launcher of Android, so there the 96 units of the round form take 88 dp. The same in all apps of the family. */
const DP = 88;

/** The parts of the drawing. A source with other parts stops here, so nothing is left out in silence. */
export function parts(svg) {
  const m = /^<svg [^>]*viewBox="0 0 96 96"><rect width="96" height="96" fill="([^"]+)"\/>(<path fill="([^"]+)" d="([^"]+)"\/><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="([^"]+)"\/>)<\/svg>$/.exec(svg);
  if (!m) throw new Error('public/icon.svg is not a ground, one path and one circle: change tools/launcher.mjs too');
  const [, ground, marks, ink, letters, cx, cy, r, dot] = m; return { ground, marks, ink, letters, dot, circle: `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z` };
}
export const round = svg => { const p = parts(svg); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${p.ground}"/><g transform="translate(48 48) scale(${ROUND}) translate(${-X} ${-Y})">${p.marks}</g></svg>`; };

/** Each file of the Android project that holds the icon, by its path. */
export function android(svg) {
  const p = parts(svg), res = 'android/app/src/main/res/', note = '<!-- Made from public/icon.svg by `npm run icons`. Do not edit. -->', shape = (d, c, in_) => `${in_}<path android:pathData="${d}" android:fillColor="${c}" />\n`;
  const vector = (size, view, body) => `<?xml version="1.0" encoding="utf-8"?>\n${note}\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${size}dp" android:height="${size}dp" android:viewportWidth="${view}" android:viewportHeight="${view}">\n${body}</vector>\n`;
  const marks = (ink, dot, in_) => shape(p.letters, ink, in_) + shape(p.circle, dot, in_);
  const middle = (scale, view, ink, dot) => `    <group android:pivotX="${X}" android:pivotY="${Y}" android:scaleX="${scale}" android:scaleY="${scale}" android:translateX="${view / 2 - X}" android:translateY="${view / 2 - Y}">\n${marks(ink, dot, '        ')}    </group>\n`;
  const small = +(ROUND * DP / 96).toFixed(5);
  return {
    [`${res}drawable/ic_launcher_foreground.xml`]: vector(108, 108, middle(small, 108, p.ink, p.dot)),
    [`${res}drawable/ic_launcher_monochrome.xml`]: vector(108, 108, middle(small, 108, '#fff', '#fff')),
    [`${res}mipmap-anydpi/ic_launcher.xml`]: vector(48, 96, shape('M0 0h96v96H0z', p.ground, '    ') + marks(p.ink, p.dot, '    ')),
    [`${res}mipmap-anydpi/ic_launcher_round.xml`]: vector(48, 96, shape('M0 48a48 48 0 1 1 96 0a48 48 0 1 1 -96 0z', p.ground, '    ') + middle(ROUND, 96, p.ink, p.dot)),
    [`${res}values/ic_launcher_background.xml`]: `<?xml version="1.0" encoding="utf-8"?>\n${note}\n<resources>\n    <color name="ic_launcher_background">${p.ground}</color>\n</resources>\n`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = await import('@playwright/test'), svg = readFileSync(at('public/icon.svg'), 'utf8'), exe = process.env.VERIFY_CHROMIUM;
  for (const [file, text] of Object.entries(android(svg))) { writeFileSync(at(file), text); console.log(`icons: ${file}`); }
  const browser = await chromium.launch(exe ? { executablePath: exe } : {}), page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  for (const [file, form, alpha] of [['public/icon-maskable-512.png', round(svg)], ['docs/play/icon-512.png', svg, 'alpha']]) {
    await page.setContent(`<style>*{margin:0}svg{display:block;width:512px;height:512px}</style>${form}`); 
    const plain = await page.screenshot({ omitBackground: true }); // 24 bits, as nothing shows through; the store asks for 32
    writeFileSync(at(file), alpha ? Buffer.from(await page.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/png').split(',')[1]; }, `data:image/png;base64,${plain.toString('base64')}`), 'base64') : plain); console.log(`icons: ${file}`);
  }
  await browser.close();
}
