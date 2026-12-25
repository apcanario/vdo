// The hand of Play among the elements of light. It is in the numbers of each step, so the echo keeps where the finger was: the trace of it is light.
import { WAYS } from '../../engine/feel.ts';
/** `at`: the first row. The far end of the scene comes to the finger, as if one steered there; what is near it goes round it, and is brighter. */
export const FEEL = (at: number) => /* glsl */`
void felt(inout vec3 p,vec4 h,vec4 g){
  if(p.z<.06)return;vec2 s=p.xy/p.z;s+=(h.xy)*h.z*(1.-1./(1.+max(0.,p.z-.75)*.9));
  for(int i=${at + 2};i<${at + 2 + WAYS};i++){vec2 d=s-L[i].xy;s+=L[i].zw*1.5*exp(-dot(d,d)*9.);}
  vec2 d=s-h.xy;float e=exp(-dot(d,d)*g.z),a=g.y*e;s=h.xy+turn(d,a)*(1.-g.x*e);p.xy=s*p.z;
}
void feel(inout vec3 p,inout vec3 q,inout vec3 col){vec4 h=L[${at}],g=L[${at + 1}];if(h.w<.5)return;felt(p,h,g);felt(q,h,g);vec2 d=p.xy/max(p.z,.06)-h.xy;col*=1.+1.3*max(0.,h.z)*exp(-dot(d,d)*14.);}`;
/** The smoke is no element, so it has an answer of its own: it is pushed and turned by the finger, and lit where the finger is. */
export const LIT = (smoke: string, at: number) => { const own = 'vec3 air(vec2 p)'; if (!smoke.includes(own)) throw new Error('the smoke has another name'); return `${smoke.replace(own, 'vec3 calm(vec2 p)')}
vec3 air(vec2 p){vec4 h=L[${at}],g=L[${at + 1}];if(h.w<.5)return calm(p);for(int i=${at + 2};i<${at + 2 + WAYS};i++){vec2 d=p-L[i].xy;p-=L[i].zw*1.5*exp(-dot(d,d)*9.);}
  vec2 d=p-h.xy;float e=exp(-dot(d,d)*g.z),a=-g.y*1.6*e,c=cos(a),s=sin(a);return calm(h.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c)*(1.+.5*e*h.z))*(1.+2.6*max(0.,h.z)*exp(-dot(d,d)*11.));}`; };
