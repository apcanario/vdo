// The pipe for a theme that draws with light. Two small textures change places: the last picture comes back a little larger, turned and faded,
// the elements of this step are drawn on it. The picture itself is that echo, and the elements of this moment over it in full size.
import { Pass } from '../effects/pass.ts';
import { inked } from './paint.ts';
import { sheet, type Pen } from './glass.ts';
import type { Frame, Rgb, Theme, Trail } from './types.ts';

/** Pixels of the shorter side of the echo, in every picture: so a film of 1080 has the same echo as the page. It is soft anyway, and it is drawn 30 times in a second. */
export const SOFT = 200;
/** Units of the textures: 0 the echo, 1 the signs, 2 the clouds, 5 to 7 the elements, 9 the picture of the skins, 10 their table. The effects have 3, 4 and 8 (src/effects/pass.ts). */
/** The skins have so much of the points of the picture: they are clouds, and each point of them is dear. */ const COARSE = .53;
/** Of a light no more than this may be left when a step is forgotten: less than what a screen can show. */ const LEFT = .003;
const FULL = '#version 300 es\nout vec2 at;void main(){at=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(at*2.-1.,0,1);}';
const HEAD = (t: Theme) => `#version 300 es\nprecision highp float;precision highp int;\nuniform vec2 res;uniform vec4 L[${t.size}];\n`;
/** Where each element stands is worked out once, into a table of three textures, and its four corners read it there: that work is much the largest, and a slow machine did it four times. `WIDE` elements in a row of the table. */
const WIDE = 128;
const PLACE = (t: Theme) => `${HEAD(t)}layout(location=0) out vec4 tabA;layout(location=1) out vec4 tabB;layout(location=2) out vec4 tabC;
#define ELEMENT (int(gl_FragCoord.y)*${WIDE}+int(gl_FragCoord.x))
${t.light!.element}
void main(){vec3 p,q,col;float wide,sign;element(p,q,wide,col,sign);tabA=vec4(p,wide);tabB=vec4(q,sign);tabC=vec4(col,1);}`;
const READ = `uniform highp sampler2D tabA,tabB,tabC;
void element(out vec3 p,out vec3 q,out float wide,out vec3 col,out float sign){int n=gl_VertexID/4;ivec2 at=ivec2(n%${WIDE},n/${WIDE});vec4 a=texelFetch(tabA,at,0),b=texelFetch(tabB,at,0);p=a.xyz;wide=a.w;q=b.xyz;sign=b.w;col=texelFetch(tabC,at,0).rgb;}`;
/** `table`: the elements come from the table. Without it, on a phone that cannot draw exact numbers, each corner works its element out. */
const VERT = (t: Theme, table: boolean) => `${HEAD(t)}uniform float gain;out vec2 e;flat out vec4 k;flat out vec3 ink;flat out float nr;
#define ELEMENT (gl_VertexID/4)
${table ? READ : t.light!.element}
void main(){
  vec3 p,q,col;float wide,sign;element(p,q,wide,col,sign);col*=gain;float px=min(res.x,res.y),near=.06;gl_Position=vec4(2,2,2,1);e=vec2(0);k=vec4(0);ink=vec3(0);nr=0.;
  if(max(col.r,max(col.g,col.b))<(sign>.5?.025:.004)||(p.z<near&&q.z<near))return;
  if(p.z<near)p=mix(q,p,(q.z-near)/(q.z-p.z));if(q.z<near)q=mix(p,q,(p.z-near)/(p.z-q.z));
  vec2 a=p.xy/p.z*px,b=q.xy/q.z*px;float ra=wide/p.z*px,rb=wide/q.z*px,least=.62,most=px*.05;ink=col*min(1.,max(ra,rb)/least);ra=clamp(ra,least,most);rb=clamp(rb,least,most);
  if(sign>.5){nr=sign;ra=rb=max(ra,1.2);}
  vec2 d=b-a;float l=length(d);d=l>1e-3?d/l:vec2(1,0);if(sign<0.&&l<1.5)sign=0.; // so short it is a point
  float r=max(ra,rb),g=sign>.5?r:r+1.+min(r*1.2,px*.010),cap=sign<0.?.5:g;vec2 c=vec2(gl_VertexID%2,gl_VertexID%4/2)*2.-1.;
  vec2 w=c.x<0.?a:b;if(min(a.x,b.x)-g>res.x*.5||max(a.x,b.x)+g<-res.x*.5||min(a.y,b.y)-g>res.y*.5||max(a.y,b.y)+g<-res.y*.5)return;
  if(sign>.5){d=vec2(1,0);w=a;cap=g;}if(sign<0.)nr=-1.;w+=d*c.x*cap+vec2(-d.y,d.x)*c.y*g;e=vec2(c.x<0.?-cap:l+cap,c.y*g);if(sign>.5)e=c;k=vec4(l,ra,rb,g);gl_Position=vec4(w/res*2.,0,1);
}`;
const SKIN = (t: Theme) => { const s = t.light!.skin!; return `${HEAD(t)}uniform sampler2D N;out vec4 w;\n${s.place}\nvoid main(){int per=${s.rings * (s.sides + 1)},n=gl_VertexID%per;vec3 p;w=skin(vec2(float(n%${s.sides + 1})/${s.sides}.,float(n/${s.sides + 1})/${s.rings - 1}.),gl_VertexID/per,p);gl_Position=vec4(p.xy*2.*min(res.x,res.y)/res,0,p.z);}`; };
const PAINT = (t: Theme) => `${HEAD(t)}uniform sampler2D N;uniform sampler2D M;uniform float calm;in vec4 w;out vec4 o;\n${t.light!.skin!.paint}\nvoid main(){vec4 c=paint(w);o=vec4(c.rgb*c.a*calm,c.a);}`;
const MADE = (t: Theme) => `#version 300 es\nprecision highp float;uniform sampler2D N;in vec2 at;out vec4 o;\n${t.light!.skin!.made.how}\nvoid main(){o=made(at);}`;
const FRAG = (t: Theme) => `${HEAD(t)}uniform sampler2D S;in vec2 e;flat in vec4 k;flat in vec3 ink;flat in float nr;out vec4 o;
void main(){
  if(nr>0.){float n=nr-1.;vec2 c=(e*.5+.5)*.98+.01;float m=texture(S,(vec2(mod(n,8.),floor(n/8.))+c)/8.).r;o=vec4(ink*m,1);return;}
  if(nr<0.&&(e.x<-.12||e.x>=k.x+.12))discard; // the next stroke of the line goes on here
  float x=clamp(e.x/max(k.x,1e-3),0.,1.),r=mix(k.y,k.z,x),d=length(vec2(e.x-clamp(e.x,0.,k.x),e.y)),m=clamp(r+.5-d,0.,1.),g=max(0.,1.-max(0.,d-r+.5)/(k.w-r+.5));o=vec4(ink*max(m,g*g*.28),1);
}`;
const ECHO = (t: Theme, last: boolean) => `${HEAD(t)}uniform sampler2D T;uniform vec3 ground;uniform float part;uniform vec2 grain;in vec2 at;out vec4 o;
${t.light!.echo}
${last ? 'uniform sampler2D O;uniform float wall;' : ''}${last || !t.light!.air ? '' : `uniform sampler2D N;\n${t.light!.air}`}
void main(){
  float px=min(res.x,res.y);vec2 p=(at-.5)*res/px;${last ? '/* between two steps the echo moves on and does not fade: it fades at the step, where the new light comes in, so its light stays the same */vec3 c=wall>1.5?vec3(0):texture(T,echo(p,part)*px/res+.5).rgb*between(part),s=.6/vec3(textureSize(O,0),1),g=wall>.5?1.-(1.-ground)*(1.-(texture(O,at+s.xy).rgb+texture(O,at+vec2(-s.x*1.4,s.y*.4)).rgb+texture(O,at+vec2(s.x*.4,-s.y*1.4)).rgb)/3.):ground;o=vec4(1.-(1.-g)*(1.-min(c,1.)),1);'
  : 'vec2 q=echo(p,1.)*px/res+.5;vec3 c=(texture(T,q+grain*vec2(.8,.3)).rgb+texture(T,q+grain*vec2(-.3,.8)).rgb+texture(T,q+grain*vec2(-.8,-.3)).rgb+texture(T,q+grain*vec2(.3,-.8)).rgb)*.25;c=fade(c,1.);' + (t.light!.air ? '/* as much as goes out in a step comes in */vec3 a=air(p)*(1.-dot(fade(vec3(1),1.),vec3(.3333)));c=min(c+a,1.);' : '') + 'o=vec4(c,1);'}
}`;
type At = Record<string, WebGLUniformLocation | null>; interface Tool { p: WebGLProgram; at: At }
interface Soft { t: WebGLTexture; f: WebGLFramebuffer }
export class Light {
  readonly canvas: HTMLCanvasElement | OffscreenCanvas; private pass: Pass | null = null; private shut = false; private table: { f: WebGLFramebuffer; high: number } | null = null; private gl: WebGL2RenderingContext | null = null; private theme: Theme; private tools: { points: Tool; step: Tool; last: Tool; flat: Tool; place: Tool | null; skin: Tool | null } | null = null; private soft: [Soft, Soft] | null = null; private wide = 0; private high = 0; private signs: WebGLTexture | null = null; private nets: [WebGLBuffer, WebGLBuffer] | null = null; private made: WebGLTexture | null = null; private wall: (Soft & { w: number; h: number }) | null = null;
  /** What stands in the first of the two textures: the step `step` of the film `film`. */ private film = 0; private step = 0;
  /** Steps that were drawn. For the tests. */ steps = 0;
  constructor(theme: Theme) {
    this.theme = theme; this.canvas = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'); this.canvas.width = this.canvas.height = 1;
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.gl = null; }); this.canvas.addEventListener('webglcontextrestored', () => { if (!this.shut) this.open(); }); this.open();
  }
  get ready() { return !!this.gl; }
  private open() {
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null; if (!gl) return; const t = this.theme;
    const make = (kind: number, text: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); return s; };
    const tool = (v: string, f: string, names: string[]): Tool => { const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, v)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'program'); return { p, at: Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)])) }; };
    this.table = null; const exact = !!gl.getExtension('EXT_color_buffer_float') && this.lay(gl, t.light!.elements);
    this.tools = { skin: t.light!.skin ? tool(SKIN(t), PAINT(t), ['res', 'L', 'N', 'M', 'calm']) : null, place: exact ? tool(FULL, PLACE(t), ['L']) : null, points: tool(VERT(t, exact), FRAG(t), ['res', 'L', 'S', 'gain', 'tabA', 'tabB', 'tabC']), step: tool(FULL, ECHO(t, false), ['res', 'L', 'T', 'grain', 'N']), last: tool(FULL, ECHO(t, true), ['res', 'L', 'T', 'O', 'wall', 'part', 'ground']), flat: tool(FULL, '#version 300 es\nprecision highp float;uniform vec3 ground;out vec4 o;void main(){o=vec4(ground,1);}', ['ground']) }; if (gl.isContextLost()) return;
    const sg = t.light!.signs(); this.signs = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.signs); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, sg.size, sg.size, 0, gl.RED, gl.UNSIGNED_BYTE, sg.data); gl.generateMipmap(gl.TEXTURE_2D); this.shape(gl, gl.LINEAR_MIPMAP_NEAREST); gl.activeTexture(gl.TEXTURE0);
    if (t.light!.cloud) { const c = t.light!.cloud(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, c.size, c.size, 0, gl.RED, gl.UNSIGNED_BYTE, c.data); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); }
    // four corners for each element, by number: a copy of one shape for each (instances) costs a slow machine three times as much
    this.made = this.wall = null; const n = t.light!.elements, l = new Uint16Array(n * 6); for (let i = 0; i < n; i++) l.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); const net = (list: Uint16Array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, list, gl.STATIC_DRAW); return b; }, own = net(l), s = t.light!.skin;
    if (s) { const q: number[] = [], row = s.sides + 1; /* the nets take turns, ring by ring: what is far in one of them may not stand before what is near in another */ for (let r = 0; r + 1 < s.rings; r++) for (let k = 0; k < s.layers; k++) for (let i = 0; i < s.sides; i++) { const a = (k * s.rings + r) * row + i; q.push(a, a + 1, a + row, a + row, a + 1, a + row + 1); } this.nets = [own, net(new Uint16Array(q))]; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, own); } else this.nets = null;
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); this.soft = null; this.wide = this.high = 0; this.film = 0; this.pass = null; this.gl = gl;
  }
  private shape(gl: WebGL2RenderingContext, small: number) { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  /** Two textures of half floats: with bytes a faint light never goes out. Where a phone cannot draw on those, bytes, and `fade` takes a little more off. */
  private room(gl: WebGL2RenderingContext, w: number, h: number): [Soft, Soft] {
    if (this.soft && this.wide === w && this.high === h) return this.soft; for (const s of this.soft ?? []) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); } const fine = gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float');
    const one = (): Soft => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); if (fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.shape(gl, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
    this.wide = w; this.high = h; this.film = 0; return this.soft = [one(), one()];
  }
  /** The table of the elements: three textures of exact numbers. False: this machine cannot draw on such ones. */
  private lay(gl: WebGL2RenderingContext, n: number): boolean {
    const high = Math.ceil(n / WIDE), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE5 + i); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WIDE, high, 0, gl.RGBA, gl.FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); }
    gl.drawBuffers([0, 1, 2].map(i => gl.COLOR_ATTACHMENT0 + i)); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (ok) this.table = { f, high }; return ok;
  }
  /** The elements of these numbers, over what stands in the frame `to`, at x, y. `gain`: so much of their light. */
  private points(gl: WebGL2RenderingContext, numbers: Float32Array, w: number, h: number, to: WebGLFramebuffer | null, x = 0, y = 0, gain = 1) {
    const { place, points: { p, at } } = this.tools!; if (place) { gl.useProgram(place.p); gl.uniform4fv(place.at.L, numbers); gl.bindFramebuffer(gl.FRAMEBUFFER, this.table!.f); gl.viewport(0, 0, WIDE, this.table!.high); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(x, y, w, h); }
    gl.useProgram(p); if (place) { gl.uniform1i(at.tabA, 5); gl.uniform1i(at.tabB, 6); gl.uniform1i(at.tabC, 7); } gl.uniform2f(at.res, w, h); gl.uniform4fv(at.L, numbers); gl.uniform1i(at.S, 1); gl.uniform1f(at.gain, gain); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.drawElements(gl.TRIANGLES, this.theme.light!.elements * 6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND);
  }
  /** The table of the skin, drawn one time. */
  private make(gl: WebGL2RenderingContext) {
    const { wide, high } = this.theme.light!.skin!.made, t = gl.createTexture(), f = gl.createFramebuffer(), p = gl.createProgram(); gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [kind, text] of [[gl.VERTEX_SHADER, FULL], [gl.FRAGMENT_SHADER, MADE(this.theme)]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); gl.attachShader(p, s); gl.deleteShader(s); }
    gl.linkProgram(p); gl.useProgram(p); gl.uniform1i(gl.getUniformLocation(p, 'N'), 2); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, wide, high); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.deleteFramebuffer(f); gl.deleteProgram(p);
    gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], /* where the wall folds away it would else be read so small that a dark line stands there */ [gl.TEXTURE_MAX_LEVEL, 4]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); return t;
  }
  /** A picture of its own for the skins, on black: it is light, and light only adds to a ground. */
  private stand(gl: WebGL2RenderingContext, numbers: Float32Array, W: number, H: number, ink: number) {
    const w = Math.max(2, Math.round(W * COARSE)), h = Math.max(2, Math.round(H * COARSE)); if (!this.wall || this.wall.w !== w || this.wall.h !== h) { if (this.wall) { gl.deleteTexture(this.wall.t); gl.deleteFramebuffer(this.wall.f); } const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.shape(gl, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.wall = { t, f, w, h }; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.wall.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); this.skins(gl, numbers, w, h, ink);
  }
  /** The skins, from the far to the near: each covers what is behind it. */
  private skins(gl: WebGL2RenderingContext, numbers: Float32Array, w: number, h: number, ink: number) { const s = this.theme.light!.skin!, { p, at } = this.tools!.skin!; gl.useProgram(p); gl.uniform2f(at.res, w, h); gl.uniform4fv(at.L, numbers); gl.uniform1i(at.N, 2); gl.uniform1i(at.M, 10); /* turned round on a light ground, the same light weighs more: the walls take less of it */ gl.uniform1f(at.calm, 1 - .65 * ink); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.nets![1]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawElements(gl.TRIANGLES, s.layers * (s.rings - 1) * s.sides * 6, gl.UNSIGNED_SHORT, 0); gl.disable(gl.BLEND); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.nets![0]); }
  /** The two textures stand at the newest step of the trail. */
  private follow(gl: WebGL2RenderingContext, t: Trail, w: number, h: number) {
    let [a, b] = this.room(gl, w, h); const n = this.theme.size * 4, row = (i: number) => t.list.subarray(i * n, (i + 1) * n), gone = t.step - this.step; let last = 0; for (let left = 1; last < t.count && left > LEFT; last++) left *= this.theme.light!.left(row(t.count - 1 - last)); let from = t.count - gone; gl.viewport(0, 0, w, h);
    if (this.film !== t.film || gone < 0 || gone > last) { from = t.count - last; gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    const { p, at } = this.tools!.step; for (let i = from; i < t.count; i++) { gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(at.res, w, h); gl.uniform2f(at.grain, 1 / w, 1 / h); gl.uniform4fv(at.L, row(i)); gl.uniform1i(at.T, 0); if (at.N) gl.uniform1i(at.N, 2); gl.drawArrays(gl.TRIANGLES, 0, 3); /* a very short echo is there for the smoke alone: it takes less of the strokes */ this.points(gl, row(i), w, h, b.f, 0, 0, Math.min(1, this.theme.light!.left(row(i)) * 2)); [a, b] = [b, a]; this.steps++; }
    this.soft = [a, b]; this.film = t.film; this.step = t.step; return a;
  }
  /** ground + (1 - ink - ground) x what stands there: at 0 light over the ground, at 1 the ground without that light. What is taken away and what is added are two goes, each with its colours. */
  private turn(gl: WebGL2RenderingContext, g: Rgb, ink: number, w: number, h: number, x: number, y: number) {
    const k = g.map(v => 1 - ink - v), less = k.map(v => v < 0); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.enable(gl.BLEND); gl.useProgram(this.tools!.flat.p); gl.uniform3fv(this.tools!.flat.at.ground, g); gl.blendColor(Math.abs(k[0]), Math.abs(k[1]), Math.abs(k[2]), 1); gl.blendFunc(gl.ONE, gl.CONSTANT_COLOR);
    for (const sign of [false, true]) { if (!less.includes(sign)) continue; gl.colorMask(less[0] === sign, less[1] === sign, less[2] === sign, false); gl.blendEquation(sign ? gl.FUNC_SUBTRACT : gl.FUNC_ADD); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.colorMask(true, true, true, true); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
  }
  draw(w: number, h: number, f: Frame, x = 0, y = 0): boolean {
    const gl = this.gl, c = this.canvas; if (!gl || gl.isContextLost()) return false; if (c.width < x + w || c.height < y + h) { c.width = Math.max(c.width, x + w); c.height = Math.max(c.height, y + h); }
    // on a light ground the elements take light away: they are drawn on black, and that is turned round on the ground
    const ink = inked(f.ground), ground: Rgb = ink > 0 ? [0, 0, 0] : f.ground, now = f.layers[0].numbers, t = f.trail, k = Math.min(1, SOFT / Math.min(w, h)); let a: Soft | null = null; if (t && t.count && this.theme.light!.left(now) > 0) a = this.follow(gl, t, Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    const skin = !!this.nets && this.theme.light!.skin!.on(now); if (skin) { this.made ??= this.make(gl); this.stand(gl, now, w, h, ink); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(x, y, w, h);
    if (a || skin) { const { p, at } = this.tools!.last; gl.useProgram(p); if (a) gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(at.O, 9); /* 2: there is no echo */ gl.uniform1f(at.wall, skin ? a ? 1 : 2 : 0); gl.uniform2f(at.res, w, h); gl.uniform1f(at.part, a ? t!.part : 0); gl.uniform3fv(at.ground, ground); gl.uniform4fv(at.L, now); gl.uniform1i(at.T, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else { gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, w, h); gl.clearColor(...ground, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); }
    this.points(gl, now, w, h, null, x, y); if (ink > 0) this.turn(gl, f.ground, ink, w, h, x, y); if (f.over) (this.pass ??= new Pass(gl)).draw(w, h, f.over, x, y); return true;
  }
  sheet(w: number, h: number, cols: number, list: Frame[]) { return sheet(this, this.gl, w, h, cols, list); }
  end() { this.shut = true; this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); this.gl = null; }
  /** The canvas has just this size: copying a large one for a small picture costs as much as a large picture. */
  fit(w: number, h: number) { if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  copy(g: Pen, w: number, h: number, f: Frame): boolean { const ok = this.draw(w, h, f); if (ok) g.drawImage(this.canvas, 0, this.canvas.height - h, w, h, 0, 0, w, h); return ok; }
}
