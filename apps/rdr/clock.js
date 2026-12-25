// Clock. Where things are right now: the settings, the turn count, whether it plays, what just sounded.
// The only place the engines are asked what happens next. It turns their answers into times and hands them to the sound.
import { events, SCALES, DEFAULTS } from './engine.js';
import * as H from './harmony.js';
import * as K from './pulse.js';
import * as B from './bloom.js';
import * as S from './sound.js';
import { clock } from './engines/clock.js';
export const PROG={'i · VI · III · VII':[0,5,2,6],'i · iv':[0,3],'i · VII · VI · VII':[0,6,5,6],'i only':[0]};
export const fresh=()=>({...DEFAULTS,bars:[...DEFAULTS.bars],seed:2,centre:66,span:2,gap:0,loop:8,len:2.5,space:0.5,pad:0.5,tone:1,drive:0,chorus:0,phaser:0,sweep:0,wobble:0,echo:0,noise:0,ncol:0.2,waves:0,wlen:10,drum:0,dHits:4,dRand:0,dSync:1,dBpm:100,dPunch:0.4,dLen:0.3,dOwn:0,dDrive:0,dTone:0.6,dRev:0.1,chordLaps:4,glide:2,hCentre:57,hSpan:3,hGap:0,bass:0.6,duck:0,bProg:0,stageLaps:4,bGlide:2,stagger:0.6,bOrder:'largest leap last',unison:1,rOver:0,saw:0});
// C is the one shared state. T counts turns, tS is the audio time everything is scheduled up to, D is the free drum's own count.
export const C={P:fresh(),scaleKey:'minor',progKey:'i · VI · III · VII',T:0,tS:0,D:0,manual:null,playing:false,view:'radar',mine:[],sel:null,flashes:[],thumps:[],touches:new Map()};
// Harmony settings are derived from the controls; the two engines never touch each other.
export const hp=()=>{const P=C.P;return {...H.DEFAULTS,root:P.root,scale:SCALES[C.scaleKey],degrees:PROG[C.progKey],chordLaps:P.chordLaps,glide:P.glide,centre:P.hCentre,span:P.hSpan,gap:P.hGap};};
// The bloom side's settings: the same pad voices and bass, given written stages in place of chords.
// bProg 0..5 is a built-in progression; from 6 on it is one of Pedro's own, kept in C.mine.
export const bProgOf=v=>{const L=B.PROGRESSIONS.length;return v<L?v:(C.mine[v-L]||0);};
export const bp=()=>{const P=C.P;return {...B.DEFAULTS,progression:bProgOf(P.bProg),stageLaps:P.stageLaps,glide:P.bGlide,stagger:P.stagger,order:P.bOrder,unison:!!P.unison,seed:P.seed};};
export const bloomSide=()=>C.view==='bloom';
const ease=x=>x*x*(3-2*x);
// Where the pad and bass would be at turn t on the side showing now: chords from harmony.js, or stages from bloom.js.
const target=t=>bloomSide()?[...B.voicesAt(bp(),t),B.bassAt(bp(),t)]:[...H.voicesAt(hp(),t),H.bassAt(hp(),t)];
// The notes a ring may play at turn t, as the settings stand now: the chord, or on the bloom side the stage (low rings switch first on both).
const pool=()=>{const N=C.P.rings;if(bloomSide()){const b=bp();return (turn,ring)=>B.poolAt(b,turn,ring,N);}const h=hp();return (turn,ring)=>H.poolAt(h,turn,ring,N);};
// A Harmony change made by hand is not a jump: the pad glides from where it is to where the new settings put it,
// over the Glide time, and the rings switch over low to high, exactly as at a chord change.
export function manualG(t){const m=C.manual;if(!m)return 1;const x=(t-m.T0)/m.dur;return x>=1?1:Math.max(0,x);}
export function padNow(t){const to=target(t),x=manualG(t);if(x>=1)return to;const e=ease(x);return C.manual.from.map((p,k)=>p+(to[k]-p)*e);}
// A flip between the sides is a hand change too: the voices glide from where they are, over the new side's Glide.
export function change(apply){const from=padNow(C.T),old=pool();apply();C.manual={from,old,T0:C.T,dur:Math.max(bloomSide()?C.P.bGlide:C.P.glide,0.25)};}
// What the melody engine needs that the settings alone do not say: the scale, and which chord each ring hears.
export function derive(){const P=C.P;P.scale=SCALES[C.scaleKey];
  P.chord=(turn,ring)=>manualG(turn)>=ring/P.rings?pool()(turn,ring):C.manual.old(turn,ring);}
export function reset(){C.P=fresh();C.scaleKey='minor';C.progKey='i · VI · III · VII';C.T=0;C.D=0;C.manual=null;}
// The turn that is sounding this instant (the schedule runs a little ahead of it).
export const turnNow=()=>C.playing?C.T-(C.tS-S.now())/C.P.loop:C.T;
// The touch pad's geometry: its range, the notes a finger may rest on, and the pitch a finger sounds as it settles.
export const padRange=()=>[C.P.centre-C.P.span*6-1,C.P.centre+C.P.span*6+1];
export const scalePcs=()=>C.P.scale.map(s=>((C.P.root+s)%12+12)%12);
export function padPitch(t,now){const lean=0.34*Math.exp(-(now-t.moved)/0.35);return t.target+(t.p-t.target)*lean;}
// Noise that breathes: each wave rises quickly and falls slowly, louder and brighter at the crest, and no two are quite alike.
let wavePh=0,waveN=0;
const wr=n=>{let h=Math.imul(n+1,2654435761);h^=h>>>15;return((h>>>0)%1000)/1000;};
function waves(dt,end){const P=C.P;
  wavePh+=dt/(P.wlen*(0.8+0.4*wr(waveN)));if(wavePh>=1){wavePh-=1;waveN++;}
  const x=wavePh,r=0.3,shape=(x<r?Math.pow(x/r,2):Math.pow((1-x)/(1-r),1.6))*(0.6+0.4*wr(waveN+77)),amt=(1-P.waves)+P.waves*shape;
  S.noise(P.noise*0.1*amt,150*Math.pow(80,P.ncol)*(1+P.waves*shape*2.5),end);
}
// Each window of audio time, from tS to end, is the next slice of turns: ask what falls in it, convert to seconds, schedule it.
function tick(tS,end){
  const P=C.P,T=C.T,dt=end-tS,dT=dt/P.loop;
  if(C.view==='radar'||(C.view==='bloom'&&P.rOver))for(const ev of events(P,T,T+dT)){const at=S.note(ev,tS+(ev.turn-T)*P.loop,P);if(at!==null)C.flashes.push({ring:ev.ring,dot:ev.dot,at,turn:ev.turn,note:ev.note});}   // on the touch pad the rings are silent (you are the melody); on the bloom side they play only with Rings over it
  // drum: synced, a cycle is one melody lap; free, a cycle is one bar at its own tempo and it drifts against the melody
  const cyc=P.dSync?P.loop:240/P.dBpm,c0=P.dSync?T:C.D,dC=dt/cyc;
  if(P.drum>0)for(const ev of K.events({hits:P.dHits,random:P.dRand,seed:P.seed+100},c0,c0+dC))C.thumps.push(S.thump(ev,tS+(ev.cycle-c0)*cyc,P));
  C.D+=dC;waves(dt,end);
  C.T=T+dT;C.tS=end;
  S.move(padNow(C.T),end);
}
const beat=clock({get currentTime(){return S.now();}},{ahead:0.3,every:0.025},tick);   // 0.3 s ahead, so a busy screen cannot make a note late. The audio does not exist yet, so it asks sound.js for the time
export function start(){if(!S.ready())S.init(C.P,padNow(C.T));S.wake();
  C.tS=S.hold(padNow(C.T),C.P);C.playing=true;S.apply(C.P,true);beat.start(C.tS);}
export function stop(){C.playing=false;beat.stop();S.rest();S.apply(C.P,false);}
