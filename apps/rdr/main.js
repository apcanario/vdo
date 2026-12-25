// The player's hands: the controls, the three layouts, the touches. The clock keeps time (clock.js), the sound
// plays (sound.js), the screen draws (screen.js); this file only wires them to the page.
import { SCALES } from './engine.js';
import * as H from './harmony.js';
import * as B from './bloom.js';
import * as S from './sound.js';
import * as W from './saw.js';
import { C, PROG, bloomSide, bProgOf, change, derive, reset, start, stop, padNow, padRange, scalePcs, padPitch, hp, turnNow } from './clock.js';
import { NAMES, cv, draw, size } from './screen.js';
import { radar, pad, bloom, face, lay } from './plate.js';   // the parts that lie on the canvases
import { marksOf } from './lib/instruments/radar.js';
import { choose } from './lib/instruments/bloom.js';
import { fingersOf } from './lib/instruments/touch-pad.js';
import './lib/tabs.js';   // the toolkit's behaviour library: arrow keys, one Tab stop, named panels (lib/lock.json)
import { mount, named, set } from './lib/core.js';
import { buzz as vibrate } from './engines/haptics.js';
import { awake } from './engines/wake-lock.js';
import { stage } from './engines/stage.js';
const where=(lo,hi)=>v=>['low','low-mid','mid','mid-high','high'][Math.min(4,Math.floor(5*(v-lo)/(hi-lo+1)))];
const oct=v=>v+' oct',gapf=v=>v?Math.round(v*100)+'%':'even',pct=v=>Math.round(v*100)+'%',off=v=>v?Math.round(v*100)+'%':'off';
// [key, label, min, max, step, format, tab, glides?, heading]
/** @type {[string, string, number, number, number, (v: number) => string|number, string, number?, string?, (() => any)?][]} */
const DEF=[
 ['rings','Rings',2,12,1,v=>v,'melody',0,'Pattern'],['maxDots','Max dots',1,4,1,v=>v,'melody'],
 ['spread','Spread',0,1,0.01,v=>v.toFixed(2),'melody'],['grid','Grid',0,16,4,v=>v||'off','melody'],
 ['drift','Drift',-1,1,0.05,v=>(v>0?'+':'')+v.toFixed(2),'melody'],['probability','Probability',0.1,1,0.05,pct,'melody'],
 ['centre','Centre',42,90,1,where(42,90),'melody',0,'Range'],['span','Octaves',1,5,1,oct,'melody'],['gap','Gap',0,1,0.05,gapf,'melody'],
 ['chordLaps','Chord length',1,8,1,v=>v+' laps','harmony',0,'Movement'],['glide','Glide',0,8,0.25,v=>v+' laps','harmony'],
 ['bass','Bass note',0,1,0.01,off,'harmony',0,'Foundation'],
 ['hCentre','Centre',36,78,1,where(36,78),'harmony',1,'Range'],['hSpan','Octaves',1,5,1,oct,'harmony',1],['hGap','Gap',0,1,0.05,gapf,'harmony',1],
 ['stageLaps','Stage length',1,8,1,v=>v+(v>1?' laps':' lap'),'bloom',1,'Movement'],['bGlide','Glide',0,8,0.25,v=>v+' laps','bloom'],['stagger','Stagger',0,1,0.01,pct,'bloom'],
 ['loop','Loop',2,40,1,v=>v+'s','sound'],['len','Note length',0.2,6,0.1,v=>v.toFixed(1)+'s','sound'],
 ['pad','Pad level',0,1,0.01,pct,'sound'],
 ['tone','Tone',0,1,0.01,v=>v>=0.98?'open':v<0.35?'dark':v<0.7?'warm':'bright','fx',0,'Colour'],['sweep','Tone sweep',0,1,0.01,off,'fx'],['drive','Drive',0,1,0.01,v=>!v?'off':v<0.5?'warm':'fuzz','fx'],
 ['chorus','Chorus',0,1,0.01,off,'fx',0,'Movement'],['phaser','Phaser',0,1,0.01,off,'fx'],['wobble','Tape wobble',0,1,0.01,off,'fx'],
 ['echo','Echo',0,1,0.01,off,'fx',0,'Space'],['space','Reverb',0,1,0.01,off,'fx'],
 ['noise','Noise',0,1,0.01,off,'fx',0,'Texture'],['ncol','Noise colour',0,1,0.01,v=>v<0.35?'brown':v<0.7?'soft':'white','fx'],
 ['waves','Waves',0,1,0.01,v=>v?Math.round(v*100)+'%':'static','fx'],['wlen','Wave length',3,24,1,v=>v+'s','fx'],
 ['drum','Level',0,1,0.01,off,'drum',0,'Thump'],['dPunch','Punch',0,1,0.01,v=>v<0.35?'soft':v<0.7?'round':'punchy','drum'],['dLen','Length',0.08,0.8,0.01,v=>v.toFixed(2)+'s','drum'],['duck','Duck',0,1,0.01,off,'drum'],
 ['dHits','Hits',1,32,1,v=>C.P.dSync?v+' · '+Math.round(v/C.P.loop*60)+'bpm':v+' / bar','drum',0,'Pattern'],['dRand','Random',0,1,0.01,v=>v?Math.round(v*100)+'%':'even','drum'],
 ['dBpm','Tempo',40,160,1,v=>v+' bpm','drum',0,'',()=>!C.P.dSync],
 ['dDrive','Drive',0,1,0.01,v=>!v?'off':v<0.5?'warm':'fuzz','drum',0,'Own effects',()=>C.P.dOwn],['dTone','Tone',0,1,0.01,v=>v<0.35?'dark':v<0.7?'warm':'bright','drum',0,'',()=>C.P.dOwn],['dRev','Reverb',0,1,0.01,off,'drum',0,'',()=>C.P.dOwn]];
// a control of the page; each one has what is read of it here
/** @type {(id: string) => HTMLInputElement} */ const $=id=>/** @type {any} */(document.getElementById(id));
/** @type {(id: string) => HTMLElement[]} */ const inside=id=>/** @type {any} */([...$(id).children]);
/** @type {(e: any) => string} */ const chosen=e=>e.target.value;
// Only a new word is written: the library watches the page, and then an equal word costs a layout too.
const word=(el,t,range)=>{t=String(t);if(el.textContent===t)return;el.textContent=t;range?.setAttribute('aria-valuetext',t);};   // a range says its word, "mid", and not its number
const ui={},grp={};
for(const [k,label,min,max,step,fmt,tab,glides,head,show] of DEF){
  const box=$('t_'+tab);
  if(head||!grp[tab]){grp[tab]=document.createElement('div');grp[tab].className='grp';box.append(grp[tab]);}
  let hd=null;if(head){hd=document.createElement('div');hd.className='sub';hd.textContent=head;grp[tab].append(hd);}
  const r=document.createElement('div');r.className='sl';
  const l=document.createElement('label');l.textContent=label;l.htmlFor='s_'+k;
  const i=document.createElement('input');Object.assign(i,{type:'range',id:'s_'+k,min,max,step});
  const o=document.createElement('output');
  i.addEventListener('input',()=>{const v=parseFloat(i.value);
    if(glides)hand(()=>{C.P[k]=v});else{C.P[k]=v;for(const q in ui)word(ui[q][1],ui[q][2](C.P[q]),ui[q][0]);}
    if(C.playing)S.level(k,C.P);S.apply(C.P,C.playing);tellPad();draw();});
  r.append(l,i,o);grp[tab].append(r);ui[k]=[i,o,fmt,r,show,hd];
}
// The rest of the Bloom tab: the order the voices leave in, the unison start, the melody rings over the stages, and the saw layer on the pad.
{const row=document.createElement('div');row.className='row';const o=document.createElement('select');o.id='border';o.setAttribute('aria-label','Order');row.append(o);grp.bloom.append(row);
 const g2=document.createElement('div');g2.className='grp';const hd=document.createElement('div');hd.className='sub';hd.textContent='Start';
 const r2=document.createElement('div');r2.className='row';const u=document.createElement('button');u.id='unison';u.textContent='Unison start';const ro=document.createElement('button');ro.id='rover';ro.textContent='Rings over it';const sw=document.createElement('button');sw.id='saw';sw.textContent='Saw';r2.append(u,ro,sw);g2.append(hd,r2);$('t_bloom').append(g2);}
// The editor: the stage and voice picked on the canvas, a half step down or up, copy, add and delete a stage.
// With a voice picked the steps move that voice; with none they move the whole stage. Fine sets the picked voice's cents in that stage.
{const g3=document.createElement('div');g3.className='grp';const hd=document.createElement('div');hd.className='sub';hd.id='bsel';
 const r3=document.createElement('div');r3.className='row';
 for(const [id,t,l] of [['bdn','− ½','Down a half step'],['bup','+ ½','Up a half step'],['bcopy','Copy','Copy stage'],['badd','Add','Add stage'],['bdel','Del','Delete stage']]){const b=document.createElement('button');b.id=id;b.textContent=t;b.setAttribute('aria-label',l);r3.append(b);}
 const fr=document.createElement('div');fr.className='sl';const fl=document.createElement('label');fl.textContent='Fine';fl.htmlFor='s_fine';
 const fi=document.createElement('input');Object.assign(fi,{type:'range',id:'s_fine',min:-50,max:50,step:1});const fo=document.createElement('output');fo.id='o_fine';fr.append(fl,fi,fo);
 g3.append(hd,r3,fr);$('t_bloom').insertBefore(g3,$('t_bloom').children[1]);}
for(const o of document.querySelectorAll('output'))o.setAttribute('aria-live','off');   // the range says the word: not a second time
// "Mine": edited progressions, kept on the phone. If storage fails they live until the app closes.
// The six built-in ones are never changed: editing one makes a copy, and the copy is what plays.
const MAXST=12,NB=B.PROGRESSIONS.length;
const okProg=p=>p&&typeof p.name==='string'&&Array.isArray(p.stages)&&p.stages.length>0&&p.stages.length<=MAXST&&p.stages.every(s=>Array.isArray(s)&&s.length===8&&s.every(Number.isFinite))&&(Number.isFinite(p.start)||(Array.isArray(p.start)&&p.start.length===8&&p.start.every(Number.isFinite)));
try{const m=JSON.parse(localStorage.getItem('rdr.mine')||'[]');if(Array.isArray(m))C.mine=m.filter(okProg);}catch(e){}
const keep=()=>{try{localStorage.setItem('rdr.mine',JSON.stringify(C.mine));}catch(e){}};
function fillB(){const s=$('bprog');s.textContent='';opts(s,B.PROGRESSIONS.map(p=>p.name+' · '+p.key),B.PROGRESSIONS.map((_,n)=>n));
  if(C.mine.length){const og=document.createElement('optgroup');og.label='Mine';C.mine.forEach((p,i)=>{const o=document.createElement('option');o.textContent='Mine · '+p.name+' · '+p.key;o.value=String(NB+i);og.append(o);});s.append(og);}}
function edit(fn,quiet){const P=C.P;if(!C.sel)return;if(!quiet)buzz(10);
  hand(()=>{if(P.bProg<NB){const o=B.PROGRESSIONS[P.bProg],n=C.mine.filter(p=>p.name===o.name||p.name.startsWith(o.name+' ')).length;
      C.mine.push({name:n?o.name+' '+(n+1):o.name,key:o.key,start:Array.isArray(o.start)?o.start.slice():o.start,stages:o.stages.map(s=>s.slice())});P.bProg=NB+C.mine.length-1;fillB();}
    fn(C.mine[P.bProg-NB]);});
  keep();}
// Cents: a pitch is its nearest half step plus the cents, so 61.75 is D4 at -25. Kept in the stage like any edit.
const base=p=>Math.ceil(Math.round(p*100)/100-0.5),cents=p=>Math.round((p-base(p))*100);let fining=false;   // a tie (62.5) counts as the lower note at +50
const step=d=>edit(p=>{const st=p.stages[C.sel.s],m=q=>Math.min(108,Math.max(21,q+d));if(C.sel.v>=0)st[C.sel.v]=m(st[C.sel.v]);else st.forEach((q,k)=>st[k]=m(q));});
function editUI(){const b=bProgOf(C.P.bProg),len=(typeof b==='object'?b:B.PROGRESSIONS[b]).stages.length,s=C.sel;
  if(s&&s.s>=len)C.sel=null;const on=!!C.sel;
  word($('bsel'),on?'Stage '+(C.sel.s+1)+' of '+len+(C.sel.v>=0?' · Voice '+(C.sel.v+1):''):'Stage · tap the canvas');
  $('bdn').disabled=$('bup').disabled=!on;$('bcopy').disabled=$('badd').disabled=!on||len>=MAXST;$('bdel').disabled=!on||len<=1;
  $('bdn').className=$('bup').className=on?'on':'';
  const fv=on&&C.sel.v>=0,fi=$('s_fine');fi.disabled=!fv;const c=fv?cents((typeof b==='object'?b:B.PROGRESSIONS[b]).stages[C.sel.s][C.sel.v]):0;
  if(!fining)fi.value=String(c);word($('o_fine'),fv?(c>0?'+':'')+c+' ct':'—',fi);}
// Layout. On a tablet on its side there are two panels, each with its own tabs, so two layers are open at once.
// A card lives in one place: picking a tab that is open on the other side swaps the two.
const main=document.querySelector('main'),TABS=['melody','harmony','sound','fx','drum'];
let mode='',tabL='melody',tabR='fx';
inside('tabsL').forEach(b=>{const c=/** @type {HTMLElement} */(b.cloneNode(true));c.setAttribute('aria-controls','panelR');$('tabsR').append(c);});
const tint=t=>/** @type {HTMLElement} */($('tabsL').querySelector('[data-tab='+t+']')).style.getPropertyValue('--c');
function render(){
  const land=mode==='land';if(land&&tabR===tabL)tabR=tabL==='fx'?'melody':'fx';
  // on the bloom side the Harmony tab is the Bloom tab: its own card, its own name
  const bl=bloomSide();$('t_'+(bl?'harmony':'bloom')).hidden=true;
  for(const t of TABS){const card=$('t_'+(t==='harmony'&&bl?'bloom':t)),inR=land&&t===tabR,home=$(inR?'panelR':'panel');if(card.parentNode!==home)home.append(card);card.hidden=!(t===tabL||inR);}
  for(const b of /** @type {NodeListOf<HTMLElement>} */(document.querySelectorAll('[data-tab=harmony]'))){b.dataset.full=bl?'Bloom':'Harmony';b.dataset.short=bl?'Blm':'Har';b.setAttribute('aria-label',bl?'Bloom':'Harmony');}
  for(const [id,on] of [['tabsL',tabL],['tabsR',tabR]])inside(id).forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===on)));
  $('panel').style.setProperty('--c',tint(tabL));$('panelR').style.setProperty('--c',tint(tabR));
  $(land?'trR':'trL').append($('dice'),$('reset'));
}
function pick(side,t){
  if(mode==='land'&&side==='R'){if(t===tabL)tabL=tabR;tabR=t;}else{if(mode==='land'&&t===tabR)tabR=tabL;tabL=t;}
  render();$(side==='R'?'panelR':'panel').scrollTop=0;
}
for(const side of ['L','R'])inside('tabs'+side).forEach(b=>b.onclick=()=>{buzz(10);pick(side,b.dataset.tab);});
for(const side of ['L','R'])$('tabs'+side).addEventListener('partchange',(/** @type {any} */ e)=>e.detail.item.click());   // sent for an arrow key only: it does what a tap does
function arrange(){
  const w=innerWidth,hh=innerHeight,m=(w>hh&&w>=900&&hh>=560)?'land':(w>=600&&hh>=w)?'port':'phone';
  if(m===mode)return;
  const had=/** @type {HTMLElement} */(document.activeElement??document.body);mode=m;main.className=m;render();
  // What moves to the other side, or goes with it, loses the focus of the keys: it gets it back, and what is gone, a tab of the right side or a card that closes, gives it to the chosen tab of the one row that is left.
  const to=m!=='land'&&had.closest('#tabsR,.card[hidden]')?/** @type {HTMLElement} */($('tabsL').querySelector('[aria-selected=true]')):had;
  if(to!==document.activeElement)to.focus({preventScroll:true});
}
const opts=(sel,list,vals)=>list.forEach((t,n)=>{const o=document.createElement('option');o.textContent=t;o.value=vals?vals[n]:t;sel.append(o)});
opts($('root'),NAMES,NAMES.map((_,n)=>n));opts($('scale'),Object.keys(SCALES).filter(k=>k!=='chromatic'));opts($('prog'),Object.keys(PROG));
fillB();opts($('border'),B.ORDERS.map(o=>'Order · '+o),B.ORDERS);
function sync(){const P=C.P;for(const k in ui){const u=ui[k];u[0].value=P[k];word(u[1],u[2](P[k]),u[0]);if(u[4]){u[3].hidden=!u[4]();if(u[5])u[5].hidden=!u[4]();}}
  word($('dSync'),P.dSync?'Tempo: synced':'Tempo: free');word($('dOwn'),P.dOwn?'Effects: own':'Effects: song');$('dSync').className=P.dSync?'':'on';$('dOwn').className=P.dOwn?'on':'';
  $('root').value=String(P.root);$('scale').value=C.scaleKey;$('prog').value=C.progKey;derive();
  if(P.bProg>=NB+C.mine.length)P.bProg=0;$('bprog').value=String(P.bProg);$('border').value=P.bOrder;$('unison').className=P.unison?'on':'';$('rover').className=P.rOver?'on':'';$('saw').className=P.saw?'on':'';for(const [id,on] of /** @type {[string, any][]} */([['unison',P.unison],['rover',P.rOver],['saw',P.saw]]))set($(id),'aria-pressed',!!on);W.set(P.saw);editUI();
  face();marksOf(radar).forEach((b,k)=>set(b,'aria-pressed',!!P.bars[k]));choose(bloom,C.sel?C.sel.s:-1,C.sel?C.sel.v:-1);
  S.apply(P,C.playing);tellPad();draw();}
const hand=apply=>{change(apply);sync();};   // a Harmony change made by hand glides (see clock.js)
$('root').onchange=e=>hand(()=>{C.P.root=+chosen(e)});
$('scale').onchange=e=>hand(()=>{C.scaleKey=chosen(e)});
$('prog').onchange=e=>hand(()=>{C.progKey=chosen(e)});
$('bprog').onchange=e=>{C.sel=null;hand(()=>{C.P.bProg=+chosen(e)});};
$('bdn').onclick=()=>step(-1);$('bup').onclick=()=>step(1);
$('bcopy').onclick=()=>edit(p=>{if(p.stages.length>=MAXST)return;p.stages.splice(C.sel.s+1,0,p.stages[C.sel.s].slice());C.sel={s:C.sel.s+1,v:C.sel.v};});
$('badd').onclick=()=>edit(p=>{if(p.stages.length>=MAXST)return;p.stages.push(p.stages[0].slice());C.sel={s:p.stages.length-1,v:C.sel.v};});
$('bdel').onclick=()=>edit(p=>{if(p.stages.length<=1)return;p.stages.splice(C.sel.s,1);C.sel={s:Math.min(C.sel.s,p.stages.length-1),v:C.sel.v};});
$('s_fine').addEventListener('input',e=>{if(!C.sel||C.sel.v<0)return;const c=+chosen(e);fining=true;
  edit(p=>{const st=p.stages[C.sel.s],v=C.sel.v;st[v]=Math.min(108,Math.max(21,base(st[v])+c/100));},true);fining=false;});
$('border').onchange=e=>hand(()=>{C.P.bOrder=chosen(e)});
$('unison').onclick=()=>{buzz(12);hand(()=>{C.P.unison=C.P.unison?0:1});};
$('rover').onclick=()=>{buzz(12);C.P.rOver=C.P.rOver?0:1;sync();};
$('saw').onclick=()=>{buzz(12);C.P.saw=C.P.saw?0:1;sync();};   // the saw layer (saw.js) follows whichever side is playing
$('dSync').onclick=()=>{C.P.dSync=C.P.dSync?0:1;C.D=0;sync();};
$('dOwn').onclick=()=>{C.P.dOwn=C.P.dOwn?0:1;sync();};
function play(){start();
  awake(true);   // keep the screen on while it plays, where the browser allows
  $('play').textContent='Stop';kick();}
function halt(){stop();awake(false);$('play').textContent='Play';draw();}
$('play').onclick=()=>{buzz(C.playing?15:25);try{C.playing?halt():play()}catch(e){$('play').textContent='Audio blocked'}};
$('reset').onclick=()=>{buzz(40);keysUp();reset();C.sel=null;sync();};
$('dice').onclick=()=>{buzz(25);C.P.seed=1+Math.floor(Math.random()*9999);draw();};
// The rim of the radar: a tap turns the nearest of the eight on or off. On the bloom side a tap picks the stage under the finger, and the voice if it lands on a line.
// The parts hear the finger, the keys and a screen reader (plate.js), and say it here in the same task.
radar.addEventListener('partchange',(/** @type {any} */ e)=>{const {index,on}=e.detail;C.P.bars[index]=on?1:0;buzz(on?12:8);draw();});
bloom.addEventListener('partchange',(/** @type {any} */ e)=>{const {stage,line}=e.detail;C.sel=stage<0?null:{s:stage,v:line};buzz(12);sync();});
// ---------- The touch pad: the radar's tile turned into something to play.
// Up and down is pitch across the Melody range; left to right is brightness. A finger always aims at the nearest note
// of the scale, so it cannot rest out of key. But while it moves it is loose: the pitch leans towards where the finger
// really is, by up to a third of the way, and settles onto the note when the finger stops. That lean, a slow vibrato
// that grows while a note is held, and the glide between notes are the theremin in it. Up to four fingers.
// While the pad is showing, the rings do not play: the chords, the bass and the drum carry on, and the melody is yours.
const touches=C.touches;
// Haptics: a tap is a length in ms. Interface events only, never the audio path.
// One tap at a time, at least 30 ms apart, so four fingers on the pad cannot buzz.
const buzz=ms=>vibrate(ms,30);
// The part has the fingers (lib/instruments/touch-pad.js): which one is down, where, and that the pad keeps it when it goes outside. at: 0 to 1, from the left and from the foot, with no steps.
function aim(t,at){
  const [lo,hi]=padRange(),now=S.now();t.x=at.x;t.y=1-at.y;
  t.p=hi-t.y*(hi-lo);const was=t.target;t.target=H.nearest(t.p,scalePcs());
  if(t.on&&t.target!==was){const h=hp();buzz(H.chordPcs(h,H.progress(h,turnNow()).n).includes(((t.target%12)+12)%12)?18:10);}t.moved=now;t.trail.push([t.x,t.y,now]);if(t.trail.length>60)t.trail.shift();
  S.bright(t.v,t.x);
}
function bendTouches(){if(!S.ready())return;const now=S.now();for(const t of touches.values())S.bend(t.v,padPitch(t,now));}
function land(finger,at){
  if(!S.ready())S.init(C.P,padNow(C.T));S.wake();if(!C.playing)S.apply(C.P,false);
  const v=S.touch(),t={v,moved:v.born,trail:[],col:[0,3,4,5][finger],x:0,y:0,p:0,target:0};aim(t,at);t.on=1;buzz(15);
  S.begin(v,t.target);touches.set(finger,t);kick();
}
function lift(finger){const t=touches.get(finger);if(!t)return;touches.delete(finger);S.lift(t.v);draw();}
pad.addEventListener('partchange',(/** @type {any} */ e)=>{const {phase,finger,at}=e.detail,t=touches.get(finger);
  try{if(phase==='down')land(finger,at);else if(phase==='up')lift(finger);else if(t)aim(t,at);}   // a phone with no sound throws, and has the words
  finally{const on=phase==='up'?fingersOf(pad).sort((a,b)=>b.turn-a.turn)[0]?.slot:finger;tellPad(on===undefined?null:at,touches.get(on));}});
// For a screen reader: the note that sounds (`on`), or the one that Enter would play at the place of the keys; and how bright it is. With no `at` nothing is held, or the settings changed: the part keeps the words of a held note.
function tellPad(at,on){const x=named(pad,'x'),y=named(pad,'y'),[lo,hi]=padRange(),n=on?on.target:H.nearest(hi-(1-(at?at.y:+y.value))*(hi-lo),scalePcs());
  set(y,'data-text',NAMES[((n%12)+12)%12]+(Math.floor(n/12)-1)+(touches.size?', sounding':''));set(x,'data-text',pct(at?at.x:+x.value));}
// No mouse events after a finger, so a touch leaves the focus where it is. The mark of the keys goes until the next key.
pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.removeAttribute('data-focus');});
// The note of a key goes, as when the focus goes: the part hears that, and the mark stays where it was. No keyup comes from a page that is behind, from a menu, or while the Command key of a Mac is down.
const byKey=()=>fingersOf(pad).some(f=>f.by!=='hand');
function keysUp(){if(!byKey())return;const mark=pad.dataset.focus;pad.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));if(mark)pad.dataset.focus=mark;}
pad.addEventListener('keydown',e=>{if(e.key==='Escape')letGo();else if(e.key==='Meta')keysUp();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)keysUp();});
for(const gone of ['blur','contextmenu'])addEventListener(gone,keysUp);
// The keys that play and are down, and if each went down on the pad. One that goes up and is not among them says that a keyup was lost: the note goes, and the list starts again. One of an older note is among them: it leaves the note of the next one. A key of the pad that repeats presses no button that a mouse gave the focus to.
const PLAYS=/^(Arrow\w+|Page\w+|Home|End|Enter| )$/,held=new Map();
addEventListener('keydown',e=>{if(!PLAYS.test(e.key))return;const here=pad.contains(/** @type {Node} */(e.target));
  if(!e.repeat)held.set(e.code,here);else if(!here&&held.get(e.code))e.preventDefault();},true);
addEventListener('keyup',e=>{if(PLAYS.test(e.key)&&!held.delete(e.code)){held.clear();keysUp();}},true);
// The view changes: each finger goes up, as when the system takes it. So the part forgets it too.
function letGo(){keysUp();for(const f of [...touches.keys()])pad.firstElementChild.dispatchEvent(new PointerEvent('pointercancel',{pointerId:fingersOf(pad).find(x=>x.slot===f)?.id,bubbles:true}));}
// The view button cycles Radar, Pad, Bloom. Into or out of the bloom side the pad changes what it follows (chords or stages),
// so that flip is a hand change: the voices glide from where they are (clock.js). The button names the view that comes next.
const NEXT={radar:'pad',pad:'bloom',bloom:'radar'},LABEL={radar:'Radar',pad:'Pad',bloom:'Bloom'};
$('view').onclick=()=>{buzz(15);const to=NEXT[C.view];
  letGo();
  if(pad.contains(document.activeElement))/** @type {HTMLElement} */(document.activeElement).blur();   // not each browser takes the focus from what is hidden
  if(to==='bloom'||C.view==='bloom')change(()=>{C.view=to});else C.view=to;
  $('view').textContent=LABEL[NEXT[C.view]];$('view').className=C.view==='radar'?'':'on';render();sync();};
// Frame after frame while the music plays or a finger is on the pad; the last one is drawn when both have ended.
const show=stage(cv,{draw(){bendTouches();draw();if(!C.playing&&!touches.size)show.stop();}});
function kick(){show.start();}
addEventListener('resize',()=>{arrange();size();});arrange();sync();size();lay();mount(document);
console.log('release: page ready');
