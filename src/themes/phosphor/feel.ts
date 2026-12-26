// The hand of Play among the elements of light. It is in the numbers of each step, so the echo keeps where the finger was: the trace of it is light.
// This shader is the largest of all, and each line in it makes the first picture later: so it has only what the echo cannot do.
/** So many of the last ways of the finger. The echo has the others. */ export const LAST = 3;
/** `at`: the first row. The far end of the scene comes to the finger, as if one steered there; what is near it goes round it, and is brighter. */
export const FEEL = (at: number) => /* glsl */`
void feel(inout vec3 p,inout vec3 q,inout vec3 col){
  vec4 h=L[${at}],g=L[${at + 1}];if(h.w<.5||min(p.z,q.z)<.06)return;vec2 z=vec2(p.z,q.z);vec4 s=vec4(p.xy,q.xy)/z.xxyy,d;s+=h.xyxy*h.z*(1.-1./(1.+max(vec2(0),z-.75)*.9)).xxyy;
  for(int i=${at + 2};i<${at + 2 + LAST};i++){d=s-L[i].xyxy;d*=d;s+=L[i].zwzw*1.5*exp(-9.*(d.xz+d.yw)).xxyy;}
  d=s-h.xyxy;vec4 r=d*d;vec2 e=exp(-(r.xz+r.yw)*g.z),c=cos(g.y*e),n=sin(g.y*e);s=h.xyxy+vec4(d.xz*c-d.yw*n,d.xz*n+d.yw*c).xzyw*(1.-g.x*e).xxyy;
  p.xy=s.xy*z.x;q.xy=s.zw*z.y;d=s-h.xyxy;col*=1.+1.3*max(0.,h.z)*exp(-dot(d.xy,d.xy)*14.);
}`;
/** The smoke is no element, so it has an answer of its own: it is turned by the finger, and lit where the finger is. */
export const LIT = (smoke: string, at: number) => { const own = 'vec3 air(vec2 p){', end = '*to*k*L[4].z;'; if (!smoke.includes(own) || !smoke.includes(end)) throw new Error('the smoke has another name'); return smoke.replace(end, `${end.slice(0, -1)}*lit;`).replace(own, `${own}float lit=1.;{vec4 h=L[${at}],g=L[${at + 1}];if(h.w>.5){
  vec2 d=p-h.xy;float r=dot(d,d),e=exp(-r*g.z),a=-g.y*1.6*e,c=cos(a),s=sin(a);p=h.xy+vec2(d.x*c-d.y*s,d.x*s+d.y*c)*(1.+.5*e*h.z);lit+=2.6*max(0.,h.z)*exp(-r*11.);}}`); };
