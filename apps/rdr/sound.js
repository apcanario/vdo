// Sound. Everything that makes or shapes audio, and nothing else: no engine, no screen, no clock of its own.
// It takes two kinds of message. Play this at this time: note, thump, and the touch pad's voice. Move this voice to
// this pitch by this time: move, hold, bend. The rest is levels and effects, each one number from the settings.
import { hz } from './engines/pitch.js';
import { openSound } from './engines/sound-start.js';
export { hz };   // saw.js takes it from here
let sound=null,ac=null,out=null,mus=null,mel=null,bassOsc=[],bassGain=null,wet=null,fx=null,wob=null,padGain=null,pads=[],tris=[],voices=0,saw=null;
const KD=41;   // the hardest drive: the one fixed curve is tanh(KD*x)
export const ready=()=>!!ac,now=()=>ac?ac.currentTime:0;
export function wake(){sound.wake();}
// The wobble holds the detune of each voice that it bends until it is told to let go: without this, something of every note that has ended stays in the memory.
const free=o=>wob.disconnect(o.detune);
// Slow modulations (phaser, tone sweep, wobble) are worked out once per audio block, not per sample: the same sound for far less work.
// Builds the whole graph once. pitches: the eight pad voices and the bass note, where they are right now.
export function init(P,pitches){
  sound=openSound('playback');if(!sound)throw new Error('no audio');ac=sound.ctx;   // a bigger output buffer: steadier on a phone, a touch slower under the finger
  const G=v=>{const n=ac.createGain();n.gain.value=v;return n},lfo=(rate,depth,param)=>{const o=ac.createOscillator(),d=G(depth);o.frequency.value=rate;o.connect(d);d.connect(param);o.start();};
  wob=G(0);lfo(0.43,22,wob);lfo(6.3,5,wob);   // tape wobble: a slow wow and a quick flutter, in cents, fed to every pitched voice
  const comp=ac.createDynamicsCompressor(),sub=ac.createBiquadFilter();comp.threshold.value=-14;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=0.012;comp.release.value=0.22;
  sub.type='highpass';sub.frequency.value=30;sub.Q.value=0.5;comp.connect(sub);
  // make-up gain, then a soft ceiling: straight up to 0.6, bending to a stop at 0.9, so nothing can hard-clip
  const post=G(1),ceil=ac.createWaveShaper(),cc=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*2,a=Math.abs(x);cc[i]=Math.sign(x)*(a<0.6?a:0.6+0.3*Math.tanh((a-0.6)/0.3));}
  // the curve spans inputs -2..2, so halve on the way in
  const half=G(0.5);ceil.curve=cc;sub.connect(post);post.connect(half);half.connect(ceil);ceil.connect(ac.destination);
  out=G(0.8);                                                   // everything arrives here
  mus=G(1);mus.connect(out);                                    // melody, pad and bass pass through this first, so the thump can duck them
  // drive: one fixed tanh curve that is never swapped. The slider only moves gains: into the curve (how hard), out of it (level),
  // and a dry path that takes over at zero. Swapping curves while it played was a click on every step of the slider.
  const dc=new Float32Array(8193);for(let i=0;i<8193;i++)dc[i]=Math.tanh(KD*(i/4096-1));
  const drive=(src,dst,over)=>{const dry=G(1),pre=G(1/KD),sh=ac.createWaveShaper(),post=G(0);sh.curve=dc;if(over)sh.oversample='2x';
    src.connect(dry);dry.connect(dst);src.connect(pre);pre.connect(sh);sh.connect(post);post.connect(dst);return {dry,pre,post};};
  const level=G(1),dv=drive(out,level,true);
  const mix1=G(1),chD=ac.createDelay(0.1),chWet=G(0);chD.delayTime.value=0.022;lfo(0.31,0.004,chD.delayTime);
  level.connect(mix1);level.connect(chD);chD.connect(chWet);chWet.connect(mix1);                                            // chorus
  const mix2=G(1),phWet=G(0);let node=mix1;mix1.connect(mix2);
  for(let k=0;k<4;k++){const ap=ac.createBiquadFilter();ap.type='allpass';ap.frequency.value=500+k*350;ap.frequency.automationRate='k-rate';lfo(0.13,300,ap.frequency);node.connect(ap);node=ap;}
  node.connect(phWet);phWet.connect(mix2);                                                                                  // phaser
  const tone=ac.createBiquadFilter(),master=G(1);tone.type='lowpass';tone.Q.value=0.5;tone.detune.automationRate='k-rate';mix2.connect(tone);tone.connect(master);master.connect(comp);   // tone
  const sw=ac.createOscillator(),swG=G(0);sw.frequency.value=1/(P.loop*2);sw.connect(swG);swG.connect(tone.detune);sw.start();   // tone sweep: the filter dips below the Tone setting and comes back, once every two laps
  const len=Math.floor(ac.sampleRate*4),buf=ac.createBuffer(2,len,ac.sampleRate);
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let k=0;k<len;k++)d[k]=(Math.random()*2-1)*Math.pow(1-k/len,3);}
  const rv=ac.createConvolver();rv.buffer=buf;wet=G(P.space);master.connect(wet);wet.connect(rv);rv.connect(comp);            // reverb: the level sits before it, so the one reverb can also serve the drum
  const eSend=G(0),eD=ac.createDelay(4),eFb=G(0.45);master.connect(eSend);eSend.connect(eD);eD.connect(eFb);eFb.connect(eD);eD.connect(comp);   // echo
  const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),nd=nb.getChannelData(0);for(let k=0;k<nd.length;k++)nd[k]=Math.random()*2-1;
  const ns=ac.createBufferSource(),nLP=ac.createBiquadFilter(),nG=G(0);ns.buffer=nb;ns.loop=true;nLP.type='lowpass';ns.connect(nLP);nLP.connect(nG);nG.connect(master);ns.start();   // noise
  // drum: one bus, two exits. "Song" sends it through everything above; "own" gives it a private drive, tone and reverb.
  // Its reverb is a second send into the same reverb as the song: the same sound as a reverb of its own, at half the work.
  const dBus=G(0),dSong=G(1),dPriv=G(0),dLP=ac.createBiquadFilter(),dWet=G(0);
  dLP.type='lowpass';dBus.connect(dSong);dSong.connect(out);dBus.connect(dPriv);const ddv=drive(dPriv,dLP,false);dLP.connect(comp);dLP.connect(dWet);dWet.connect(rv);
  // bass: one held note under the chord, a sine for depth and a quieter triangle so small speakers can find it
  const bLP=ac.createBiquadFilter();bLP.type='lowpass';bLP.frequency.value=320;bassGain=G(0);bLP.connect(bassGain);bassGain.connect(mus);
  [['sine',1],['triangle',0.35]].forEach(([type,lv])=>{const o=ac.createOscillator(),g1=G(lv);o.type=type;o.frequency.value=hz(pitches[8]);o.detune.automationRate='k-rate';wob.connect(o.detune);o.connect(g1);g1.connect(bLP);o.start();bassOsc.push(o);});
  fx={nb,dv,ddv,chWet,phWet,tone,sw,swG,eSend,eD,nLP,nG,dBus,dSong,dPriv,dLP,dWet};apply(P,false);
  // melody: every note passes one shared filter instead of carrying its own
  mel=ac.createBiquadFilter();mel.type='lowpass';mel.frequency.value=2200;mel.connect(mus);
  // pad: eight held voices whose pitch is moved, never restarted
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;padGain=ac.createGain();padGain.gain.value=0;lp.connect(padGain);padGain.connect(mus);
  pitches.slice(0,8).forEach((p,k)=>{const o=ac.createOscillator(),g1=ac.createGain();o.type='triangle';o.detune.value=k%2?5:-5;o.frequency.value=hz(p);g1.gain.value=0.125;o.detune.automationRate='k-rate';wob.connect(o.detune);o.connect(g1);g1.connect(lp);o.start();pads.push(o);tris.push(g1);});
  if(saw)saw.build(parts());
}
// Every effect is one slider from off to full, so it can be slid in and out while playing.
export function apply(P,playing){
  if(!fx)return;const t=ac.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,0.05);
  // drive d: the signal becomes tanh(k*x)/tanh(k) with k = 1 + 40d, then drops by 1/(1+5d). At zero the dry path plays, untouched.
  const drv=(n,d)=>{const k=1+d*40;set(n.dry.gain,d>0?0:1);set(n.pre.gain,k/KD);set(n.post.gain,d>0?1/(Math.tanh(k)*(1+d*5)):0);};
  drv(fx.dv,P.drive);
  set(fx.chWet.gain,P.chorus*0.7);set(fx.phWet.gain,P.phaser*0.9);
  set(fx.tone.frequency,200*Math.pow(100,P.tone));{const d=P.sweep*2400;set(fx.swG.gain,d);set(fx.tone.detune,-d);set(fx.sw.frequency,1/(P.loop*2));}   // up to four octaves down from Tone
  set(wob.gain,P.wobble);
  set(fx.eSend.gain,P.echo*0.6);set(fx.eD.delayTime,Math.min(3.9,P.loop/16));
  set(wet.gain,P.space);
  if(!playing){set(fx.nG.gain,0);}                                  // while playing, the noise level and colour are driven by waves() below
  set(fx.dBus.gain,P.drum*1.3);set(fx.dSong.gain,P.dOwn?0:1);set(fx.dPriv.gain,P.dOwn?1:0);
  drv(fx.ddv,P.dDrive);set(fx.dLP.frequency,80*Math.pow(100,P.dTone));set(fx.dWet.gain,P.dRev);
}
// The noise bed's level and colour, by this time. The clock shapes the waves; this only follows.
export function noise(level,cut,when){fx.nG.gain.setTargetAtTime(level,when,0.08);fx.nLP.frequency.setTargetAtTime(cut,when,0.08);}
// The thump: a sine that drops in pitch, with a quiet octave above. Punch raises where the drop starts, speeds it up,
// opens the filter and adds a short click on top. Duck dips the music under each hit so the thump is heard.
export function thump(ev,when,P){when=Math.max(when,ac.currentTime+0.005);   // never in the past: a late hit keeps its onset
  const k=P.dPunch,o=ac.createOscillator(),o2=ac.createOscillator(),g2=ac.createGain(),lp=ac.createBiquadFilter(),g1=ac.createGain(),f0=58+k*240,f1=52,drop=0.09-0.045*k;
  o.frequency.setValueAtTime(f0,when);o.frequency.exponentialRampToValueAtTime(f1,when+drop);
  o2.frequency.setValueAtTime(f0*2,when);o2.frequency.exponentialRampToValueAtTime(f1*2,when+drop);g2.gain.value=0.22+k*0.2;
  lp.type='lowpass';lp.frequency.value=140+k*2600;
  g1.gain.setValueAtTime(0.0001,when);g1.gain.exponentialRampToValueAtTime(0.5*ev.velocity,when+0.008-0.004*k);g1.gain.exponentialRampToValueAtTime(0.0001,when+P.dLen);
  o.connect(lp);o2.connect(g2);g2.connect(lp);lp.connect(g1);g1.connect(fx.dBus);
  o.start(when);o2.start(when);o.stop(when+P.dLen+0.05);o2.stop(when+P.dLen+0.05);o.onended=()=>g1.disconnect();
  if(k>0.05){const c=ac.createBufferSource(),hp=ac.createBiquadFilter(),cg=ac.createGain();c.buffer=fx.nb;hp.type='highpass';hp.frequency.value=1800;
    cg.gain.setValueAtTime(0.3*k*k*ev.velocity,when);cg.gain.exponentialRampToValueAtTime(0.0001,when+0.02);
    c.connect(hp);hp.connect(cg);cg.connect(fx.dBus);c.start(when,(ev.cycle*0.37)%1.5);c.stop(when+0.03);c.onended=()=>cg.disconnect();}
  if(P.duck>0){mus.gain.setTargetAtTime(1-P.duck*0.75,when,0.004);mus.gain.setTargetAtTime(1,when+0.05,0.08+P.dLen*0.25);}
  return when;
}
// One melody note. Returns when it will sound, or null when too many are already ringing.
export function note(ev,when,P){
  if(voices>40)return null;when=Math.max(when,ac.currentTime+0.005);   // never in the past: a late note keeps its attack instead of starting at full level
  const f=hz(ev.note),o1=ac.createOscillator(),o2=ac.createOscillator(),g2=ac.createGain(),env=ac.createGain();
  o1.type='triangle';o1.frequency.value=f;o2.frequency.value=f*2.003;g2.gain.value=0.2;
  env.gain.setValueAtTime(0.0001,when);env.gain.exponentialRampToValueAtTime(0.14*ev.velocity,when+0.04);env.gain.exponentialRampToValueAtTime(0.0001,when+P.len);
  o1.detune.automationRate=o2.detune.automationRate='k-rate';wob.connect(o1.detune);wob.connect(o2.detune);o1.connect(env);o2.connect(g2);g2.connect(env);env.connect(mel);
  o1.start(when);o2.start(when);o1.stop(when+P.len+0.05);o2.stop(when+P.len+0.05);
  voices++;o1.onended=()=>{voices--;env.disconnect();free(o1);free(o2);};
  return when;
}
// The held voices (eight pad, then the bass): glide each to its pitch by this time.
const held=(pitches,f)=>pitches.forEach((p,k)=>(k<8?[pads[k]]:bassOsc).forEach(o=>f(o,hz(p))));
export function move(pitches,when){held(pitches,(o,f)=>o.frequency.linearRampToValueAtTime(f,when));if(saw)saw.move(pitches,when);}
// Play is pressed: put the held voices on their pitches and fade them in. Returns the moment the music starts.
export function hold(pitches,P){const t=ac.currentTime+0.05;held(pitches,(o,f)=>{o.frequency.cancelScheduledValues(t);o.frequency.setValueAtTime(f,t);});if(saw)saw.hold(pitches,t);
  padGain.gain.setTargetAtTime(P.pad*0.3,t,0.5);bassGain.gain.setTargetAtTime(P.bass*0.25,t,0.5);return t;}
// The saw layer (saw.js) plugs in here while its switch is on: it gets the same move and hold messages as the pad, the place
// the pad goes, the triangles' own gains to fade, and the wobble. Unplugged (null), none of this runs.
const parts=()=>({ac,dest:padGain,tris,wob,from:pads.map(o=>o.frequency.value)});
export function plug(h){saw=h;if(h&&ac)h.build(parts());}
export function level(k,P){if(k==='pad')padGain.gain.setTargetAtTime(P.pad*0.3,ac.currentTime,0.1);if(k==='bass')bassGain.gain.setTargetAtTime(P.bass*0.25,ac.currentTime,0.1);}
export function rest(){padGain.gain.setTargetAtTime(0,ac.currentTime,0.15);bassGain.gain.setTargetAtTime(0,ac.currentTime,0.15);mus.gain.cancelScheduledValues(ac.currentTime);mus.gain.setTargetAtTime(1,ac.currentTime,0.05);}
// The touch pad's voice: a triangle and a quiet saw, a filter for brightness, a vibrato that grows while it is held.
export function touch(){
  const t=ac.currentTime,lp=ac.createBiquadFilter(),g1=ac.createGain(),lfo=ac.createOscillator(),vib=ac.createGain(),o=[ac.createOscillator(),ac.createOscillator()];
  lp.type='lowpass';lp.Q.value=0.8;g1.gain.setValueAtTime(0.0001,t);g1.gain.setTargetAtTime(0.11,t,0.03);
  lfo.frequency.value=5.2;vib.gain.value=0;lfo.connect(vib);lfo.start();
  o[0].type='triangle';o[1].type='sawtooth';const mix=[1,0.22];
  o.forEach((x,k)=>{const lv=ac.createGain();lv.gain.value=mix[k];vib.connect(x.frequency);x.detune.automationRate='k-rate';wob.connect(x.detune);x.connect(lv);lv.connect(lp);});
  lp.connect(g1);g1.connect(mus);return {o,lp,g1,lfo,vib,born:t};
}
export function bright(v,x){v.lp.frequency.setTargetAtTime(500*Math.pow(12,x),ac.currentTime,0.04);}
export function begin(v,pitch){const f=hz(pitch);v.o.forEach((x,k)=>{x.frequency.setValueAtTime(f*(k?1.004:1),v.born);x.start();});}
export function bend(v,pitch){const t=ac.currentTime,f=hz(pitch);v.o.forEach((o,k)=>o.frequency.setTargetAtTime(f*(k?1.004:1),t,0.045));v.vib.gain.setTargetAtTime(f*0.007*Math.min(1,(t-v.born)/1.2),t,0.1);}
export function lift(v){const t=ac.currentTime;v.g1.gain.cancelScheduledValues(t);v.g1.gain.setTargetAtTime(0,t,0.09);[...v.o,v.lfo].forEach(x=>x.stop(t+0.7));v.o[0].onended=()=>{v.g1.disconnect();v.o.forEach(free);};}
