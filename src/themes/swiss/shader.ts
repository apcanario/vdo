// The shader of the theme: at most three layers of flat forms, each edge from a signed distance. How each cell stands at this moment comes
// ready in a small table (`layer.ts` makes it), so a pixel only asks the one cell, or the four, that can reach it.
/** vec4 for each layer, and the most layers. */
export const SIZE = 7, LAYERS = 3;
/** The functions of one layer. They stand there once for each, with the places of its numbers written in: a slow phone reads those faster.
 *  0: kind, pitch, tall, brick  1: cos and sin of the lattice, its middle  2: first cell, how many  3: row in the table, how, forms, how far a cell reaches
 *  4: circle that holds it  5: its colour  6: the accent */
const ONE = (i: number, b: number) => /* glsl */`
vec4 cell${i}(ivec2 at,int more){ivec4 n=ivec4(L[${b + 2}]);ivec2 q=at-n.xy;if(q.x<0||q.y<0||q.x>=n.z||q.y>=n.w)return vec4(0);return texelFetch(T,ivec2(q.x*2+more,q.y+int(L[${b + 3}].x)),0);}
vec2 lattice${i}(vec2 p,float px){
  vec4 h=L[${b}],k=L[${b + 1}],m=L[${b + 3}];p-=k.zw;vec2 q=vec2(dot(p,k.xy),dot(p,vec2(-k.y,k.x)))/h.y;q.y/=h.z;float s=h.y*px,d=1e3,tone=0.,big=0.;int ka=int(m.z)%8,kb=int(m.z)/8%8;bool much=m.z>=64.,four=m.w>.501;
  hair=.8/s;float row=four?floor(q.y):floor(q.y+.5);int more=four?2:1;
  for(int j=0;j<more;j++){float y=row+float(j);if(four&&abs(q.y-y)*h.z>m.w)continue;float x=q.x-h.w*mod(y,2.),i0=four?floor(x):floor(x+.5);
    for(int i=0;i<more;i++){float at=i0+float(i);if(four&&abs(x-at)>m.w)continue;ivec2 c=ivec2(at,y);vec4 v=cell${i}(c,0);if(v.x<=0.)continue;
      vec2 e=vec2(x-at,(q.y-y)*h.z);vec4 w=vec4(0);if(much){w=cell${i}(c,1);e.y-=clamp(e.y,-w.y,w.y);}
      e=vec2(dot(e,v.yz),dot(e,vec2(-v.z,v.y)));
      float f=form(ka,e,v.x);if(ka!=kb&&v.w>0.)f=mix(f,form(kb,e,v.x),v.w);f-=(w.z+smoothstep(.7,.76,v.x))/s;
      // the accent is wiped away along a straight edge: a flat colour never fades through another
      if(f<d){d=f;big=v.x;tone=w.x>.995?1.:w.x<.005?0.:clamp((dot(e,vec2(.8,.6))-(1.-2.*w.x)*v.x*1.6)*s+.5,0.,1.);}
    }}
  return vec2(clamp(.5-d*s,0.,1.)*clamp(big*s*2.,0.,1.),tone);
}
vec2 bands${i}(vec2 p,float px,bool ring){
  vec4 h=L[${b}],k=L[${b + 1}];p-=k.zw;float s=h.y*px,x=(ring?length(p):dot(p,k.xy))/h.y,id=floor(x+.5);ivec2 c=ivec2(id,0);vec4 v=cell${i}(c,0),w=cell${i}(c,1);if(v.x<=0.)return vec2(0);
  float d=abs(x-id)-v.x-smoothstep(.46,.5,v.x)*max(.02,1./s);
  if(ring&&w.x>.005&&w.x<.995)w.x=step(x-id,v.x*(2.*w.x-1.));
  if(ring&&w.y<3.14){float g=mod(atan(p.y,p.x)-v.y,TAU);g=min(g,TAU-g);d=max(d,(g-w.y)*x);}
  return vec2(clamp(.5-d*s,0.,1.)*clamp(v.x*s*2.,0.,1.),w.x);
}
void lay${i}(vec2 p,float px,inout vec3 g,inout vec3 ink,inout vec3 col,inout float m){
  float mode=L[${b}].x,how=L[${b + 3}].y;vec2 v=mode<.5?lattice${i}(p,px):bands${i}(p,px,mode>1.5);vec4 z=L[${b + 4}];if(z.x>0.)v.x=min(v.x,clamp(.5-(length(p-z.yz)-z.x)*px,0.,1.));
  vec3 tone=v.y>0.?mix(L[${b + 5}].xyz,L[${b + 6}].xyz,v.y):L[${b + 5}].xyz;
  if(how<.5){g=col;ink=tone;m=v.x;}else if(how<1.5)m=m+v.x-2.*m*v.x;else m=max(m,v.x);col=mix(g,ink,m);
}`;
export const SHADER = /* glsl */`
const float TAU=6.2831853;
float box(vec2 q,float r){vec2 d=abs(q)-r;return max(d.x,d.y);}
float tri(vec2 p,float r){float h=r*1.347,k=1.7320508;p.x=abs(p.x)-h;p.y+=h/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)*.5;p.x-=clamp(p.x,-2.*h,0.);return -length(p)*sign(p.y);}
float hair=0.; // so much over the cut, so two halves close
float form(int k,vec2 q,float r){
  if(k==0)return length(q)-r;
  if(k==1)return tri(q,r);
  if(k==2)return box(q,r);
  if(k==3)return max(length(q+r)-2.*r,box(q,r));
  if(k==4)return max(box(q,r),(q.x+q.y)*.70710678);
  return max(length(q)-r,-q.y-hair);
}
${[0, 1, 2].map(i => ONE(i, i * SIZE)).join('')}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-res*.5)/px;vec3 g=ground,col=ground,ink=vec3(0);float m=0.;
  ${[0, 1, 2].map(i => `if(count>${i})lay${i}(p,px,g,ink,col,m);`).join('\n  ')}
  o=vec4(col,1);
}`;
