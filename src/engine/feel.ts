// How a hand on the picture (src/play/) gets into a shader: a few numbers, and what they do to the plane that all forms stand in.
/** Pieces of the way that a finger has gone. */ export const WAYS = 12;
/** vec4: 0: where the finger is, how much it is there, 1: a hand is there  1: how much nearer the plane comes under it, how far it is turned, 1 / the square of how far that reaches  2 and on: where the finger has been, and how far it still pushes there; then how much of its mark is left, four in a row */
export const HANDS = 2 + WAYS + Math.ceil(WAYS / 4);
/** Puts the hand behind this line of a shader. */
export const behind = (line: string) => (shader: string) => { if (!shader.includes(line)) throw new Error('the shader has another line there'); return shader.replace(line, `${line}p=feel(p,px);`); };
/** `p`: a point of the picture; the answer: the point of the plane that is seen there. `px` follows, so each edge stays sharp. */
export const FEEL = /* glsl */`uniform vec4 F[${HANDS}];
vec2 feel(vec2 p,inout float px){
  if(F[0].w<.5)return p;for(int i=2;i<${2 + WAYS};i++){vec2 d=p-F[i].xy;p-=F[i].zw*exp(-dot(d,d)*11.);}
  vec2 d=p-F[0].xy;float e=exp(-dot(d,d)*F[1].z),m=1.-F[1].x*e,a=F[1].y*e,c=cos(a),s=sin(a);px/=max(m,.2);return F[0].xy+vec2(d.x*c+d.y*s,d.y*c-d.x*s)*m;
}
`;
