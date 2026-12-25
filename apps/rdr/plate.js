// Plate. The parts that lie on the two canvases: the radar's marks, the touch pad, the bloom side's stages, the names of the held notes.
// A part has the touches, the keys and the words for a screen reader (lib/instruments/); screen.js draws it, main.js hears it.
// The script makes the elements, not the page: so a page that a cache still holds works with new scripts, and an old script with a new page.
import { DEFAULTS as PADS } from './harmony.js';
import * as B from './bloom.js';
import { C, bp, padNow, turnNow } from './clock.js';
import * as bloomPart from './lib/instruments/bloom.js';
const make=html=>{const t=document.createElement('template');t.innerHTML=html;return /** @type {HTMLElement} */(t.content.firstElementChild);};
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i+1)).join(''),SURFACE='<div data-el="surface"></div>';
const cv=/** @type {HTMLCanvasElement} */(document.getElementById('cv')),sc=document.getElementById('strip');
export const radar=make(`<div data-part="radar" aria-label="Radar: concentric rings with one to three dots each, and eight trigger points on the rim">${SURFACE}${many(8,k=>`<button data-el="mark" type="button" aria-label="Trigger point ${k}"></button>`)}</div>`);
// The pad takes four fingers, and the keys are one of them. Its two ranges are for the keys and a screen reader alone: no finger reaches them (plate.css).
// Tab comes to the note first. A step is a hundredth of the pad: at two octaves a quarter of a half step, so the keys can bend; Page and Shift go a tenth, Home and End to the edge.
export const pad=make(`<div data-part="touch-pad" aria-label="Touch pad: up and down is the note, left to right is the brightness. Enter or Space holds the note, Escape lets it go"><div data-el="surface">${many(4,()=>'<i data-el="finger"></i>')}</div><input data-el="y" type="range" min="0" max="1" step="0.01" tabindex="0" aria-label="Note"><input data-el="x" type="range" min="0" max="1" step="0.01" tabindex="-1" aria-label="Brightness"></div>`);
export const bloom=make(`<div data-part="bloom" aria-label="Bloom: time from left to right, one line for each voice">${SURFACE}<input data-el="stage" type="range" min="0" value="0" aria-label="Stage" data-text="{value} of {max}" data-none="none"><input data-el="line" type="range" min="0" max="8" value="0" aria-label="Voice" data-text="{value} of {max}" data-none="all"></div>`);
export const strip=make(`<div data-part="strip" aria-label="The eight pad voices and the bass note"><ul data-el="notes" role="list">${many(PADS.voices,k=>`<li>Voice ${k} <span data-el="note"></span></li>`)}<li>Bass note <span data-el="note"></span></li></ul></div>`);
// A finger that leaves the glass while it moves is a throw for the browser, and the next tap on a button then only ends the throw. So each move is used: in the radar, the pad and the bloom side by noThrow()
// of the library, and here for the strip, whose part has no touches: there the finger is on the canvas, which does nothing with a tap.
sc.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
// The pitches the bloom side can reach: every stage and the start, and where a flip began, with a little room.
export const stagesOf=b=>(typeof b.progression==='object'?b.progression:B.PROGRESSIONS[b.progression%B.PROGRESSIONS.length]).stages.length;
export function bloomRange(b){const L=stagesOf(b),all=[...B.stage(b,-1)];
  for(let n=0;n<L;n++)all.push(...B.stage(b,n));if(C.manual)all.push(...C.manual.from.slice(0,8));
  return [Math.min(...all)-2,Math.max(...all)+2];}
// Asked for in each picture and at each touch, so a touch takes the line where it is now. The lines are the pad's own pitches (padNow), so a flip is drawn as it sounds.
bloomPart.feed(bloom,()=>{const b=bp(),[low,high]=bloomRange(b);
  return {w:cv.clientWidth,h:cv.clientHeight,turn:turnNow(),length:b.stageLaps,stages:stagesOf(b),lines:8,low,high,at:padNow,chosen:C.sel&&{stage:C.sel.s,line:C.sel.v}};});
/** The part of the view that is on is there; the two others are not, for a finger, a key and a screen reader. */
export function face(){for(const [view,part] of /** @type {[string, HTMLElement][]} */([['radar',radar],['pad',pad],['bloom',bloom]]))part.hidden=C.view!==view;}
/** Put the parts on the page. A page from a cache does not link the styles: then they come first. */
export function lay(){
  const put=()=>{const plate=document.createElement('div');plate.id='plate';cv.before(plate);plate.append(cv,radar,pad,bloom);sc.after(strip);
    for(const c of [cv,sc]){c.removeAttribute('aria-label');c.setAttribute('aria-hidden','true');}};
  const late=['plate.css','lib/instruments/radar.css','lib/instruments/bloom.css','lib/instruments/strip.css'].filter(f=>!document.querySelector(`link[href="${f}"]`));
  if(!late.length)return put();
  Promise.all(late.map(f=>new Promise(done=>{const l=document.createElement('link');l.rel='stylesheet';l.href=f;l.onload=l.onerror=done;document.head.append(l);}))).then(put);}
