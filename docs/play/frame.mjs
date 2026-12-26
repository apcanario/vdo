// The frame of the store pictures and the banner: the same in all apps of the family. All sizes are for a picture that is 1080 wide.
import { readFileSync } from 'node:fs';
import { parts } from '../../tools/launcher.mjs';

const p = parts(readFileSync(new URL('../../public/icon.svg', import.meta.url), 'utf8')), at = f => readFileSync(new URL(f, import.meta.url)).toString('base64');
/** Each kind: the size of the picture, and how many of its points the app gets for one of its own. */
export const SIZES = { phone: [1080, 1920, 2], 'tablet-7': [1296, 2304, 1.6], 'tablet-10': [1620, 2880, 1.5] };
/** Where the app stands in a picture: 80 left, right and below, from 320 on. Its page has just this shape, so nothing is cut or stretched. */
export const screen = kind => { const [w, h, scale] = SIZES[kind], k = w / 1080, box = { x: 80 * k, y: 320 * k, width: w - 160 * k, height: h - 400 * k }; return { ...box, scale, page: { width: box.width / scale, height: box.height / scale } }; };
/** One picture: the words on top, the circle at place 3 of 6 under them, the app below. */
export const framed = (kind, caption, png) => {
  const [w, h] = SIZES[kind], k = w / 1080, s = screen(kind);
  return `<style>@font-face{font-family:DM;font-weight:800;src:url(data:font/woff2;base64,${at('../../node_modules/@fontsource/dm-sans/files/dm-sans-latin-800-normal.woff2')})}*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${p.ground}"/><text x="${80 * k}" y="${160 * k}" fill="${p.ink}" style="font:800 ${76 * k}px DM">${caption}</text><circle cx="${454.8 * k}" cy="${240 * k}" r="${34 * k}" fill="${p.dot}"/><clipPath id="c"><rect x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" rx="${24 * k}"/></clipPath><image x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}" clip-path="url(#c)" href="data:image/png;base64,${png.toString('base64')}"/></svg>`;
};
export const BANNER = `<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500"><rect width="1024" height="500" fill="${p.ground}"/><g transform="translate(72 285) scale(6.3889) translate(-10 -58)"><path fill="${p.ink}" d="${p.letters}"/></g><circle cx="430.8" cy="400" r="34" fill="${p.dot}"/></svg>`;
