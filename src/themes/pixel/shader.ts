// The shader of the theme: a coarse grid of cells, each one of three colours. Which one comes ready in a table (`grid.ts` makes it), 8 cells in
// each of its columns. The sound works here, on the finished grid, and in whole cells.
/** vec4. 0: row in the table, cells across and up, cells in a shorter side  1: a wave from the middle: where and how far; rows pushed aside; the step of time
 *  2: cells that flash  3, 4, 5: ground, form, accent */
export const SIZE = 6;
export const SHADER = /* glsl */`
float luck(vec2 p,float s){uvec3 q=uvec3(ivec3(p,s)+4096);uint n=(q.x*1597334673u)^(q.y*3812015801u)^(q.z*2798796415u);n*=1597334673u;n^=n>>15;return float(n>>8)/16777216.;}
vec3 cell(vec2 c){
  vec2 g=L[0].yz,m=c-g*.5+.5;vec4 w=L[1];
  if(w.y>0.){float r=length(m),k=(r-w.x)/3.;c-=round(m/max(r,1.)*w.y*exp(-k*k));}
  if(w.z>0.)c.x+=round(w.z*sin(floor(c.y/3.)*2.4+w.w*1.7));
  if(c.x<0.||c.y<0.||c.x>=g.x||c.y>=g.y)return L[3].rgb;
  float i=c.y*g.x+c.x;int t=int(i)/4,at=t/2;ivec2 q=ivec2((at%64)*2+t%2,int(L[0].x)+at/64);float v=texelFetch(T,q,0)[int(i)%4];
  if(L[2].x>0.&&luck(floor(c/2.),w.w)<L[2].x)v=v>.5?0.:2.;
  return v>1.5?L[5].rgb:v>.5?L[4].rgb:L[3].rgb;
}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner-res*.5)/px*L[0].w+L[0].yz*.5-.5,i=floor(p),f=clamp((p-i-.5)*px/L[0].w+.5,0.,1.);
  vec3 a=cell(i);if(f.x<=0.&&f.y<=0.){o=vec4(a,1);return;}
  o=vec4(mix(mix(a,cell(i+vec2(1,0)),f.x),mix(cell(i+vec2(0,1)),cell(i+1.),f.x),f.y),1);
}`;
