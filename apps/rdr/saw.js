// Saw. A layer on the pad: eight sawtooth waves, one per pad voice, slightly detuned in pairs, through one shared low-pass,
// into the same place the pad goes. Off, it does not exist: no oscillator, no node, and sound.js has nothing plugged in.
// On, it plugs into sound.js and follows the pad's own messages (move this voice to this pitch by this time), on either side.
// The triangles fade out as the saws fade in, over about half a second, and back.
import { hz, plug } from './sound.js';
const LV=0.07,CUT=1400,FADE=0.12,GONE=650;   // level per voice, filter, fade time constant (s; ~0.5 s to silence), when a faded layer is taken down (ms)
let want=false,v=null,timer=null;
// Called by sound.js once the audio exists: build the voices and fade them in.
function build(x){
  if(!v){const {ac,dest,wob,from}=x,t=ac.currentTime,lp=ac.createBiquadFilter(),g=ac.createGain();
    lp.type='lowpass';lp.frequency.value=CUT;lp.Q.value=0.7;g.gain.value=0;lp.connect(g);g.connect(dest);
    const o=from.map((f,k)=>{const s=ac.createOscillator();s.type='sawtooth';s.detune.value=k%2?7:-7;s.detune.automationRate='k-rate';wob.connect(s.detune);
      s.frequency.setValueAtTime(f,t);s.connect(lp);s.start(t);return s;});
    v={x,o,lp,g};}
  fade(true);
}
function fade(on){const {ac,tris}=v.x,t=ac.currentTime;
  v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(on?LV:0,t,FADE);
  tris.forEach(g=>{g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(on?0:0.125,t,FADE);});}
const hook={build,
  move(p,when){if(v)v.o.forEach((o,k)=>o.frequency.linearRampToValueAtTime(hz(p[k]),when));},
  hold(p,t){if(v)v.o.forEach((o,k)=>{o.frequency.cancelScheduledValues(t);o.frequency.setValueAtTime(hz(p[k]),t);});}};
// The switch. Off fades the saws out, then stops, disconnects and unplugs them. Flipped back on in the fade, they come back.
export function set(on){on=!!on;if(on===want)return;want=on;clearTimeout(timer);
  if(on){plug(hook);return;}
  if(!v){plug(null);return;}
  fade(false);
  timer=setTimeout(()=>{if(want||!v)return;const {ac,wob}=v.x,t=ac.currentTime;v.o.forEach(o=>{o.stop(t);o.disconnect();wob.disconnect(o.detune);});v.lp.disconnect();v.g.disconnect();v=null;plug(null);},GONE);
}
