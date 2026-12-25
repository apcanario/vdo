// The shader of the theme: at most three layers of flat forms, each edge from a signed distance. How each cell stands at this moment comes
// ready in a small table (`layer.ts` makes it), so a pixel only asks the one cell, or the four, that can reach it.
/** vec4 for each layer, and the most layers. */
export const SIZE = 8, LAYERS = 3;
/** The functions of one layer. They stand there once for each, with the places of its numbers written in: a slow phone reads those faster.
 *  0: kind, pitch, tall, brick  1: cos and sin of the lattice, its middle  2: first cell, how many  3: row in the table, how, forms, how far a cell reaches
 *  4: circle that holds it  5: its colour, hatched or not  6: the accent, and which space it stands in  7: numbers of that space */
const ONE = (i: number, b: number, more: (i: number, b: number) => string) => /* glsl */`
vec4 cell${i}(ivec2 at,int more){ivec4 n=ivec4(L[${b + 2}]);ivec2 q=at-n.xy;if(q.x<0||q.y<0||q.x>=n.z||q.y>=n.w)return vec4(0);return texelFetch(T,ivec2(q.x*2+more,q.y+int(L[${b + 3}].x)),0);}
vec2 lattice${i}(vec2 p,float px){
  vec4 h=L[${b}],k=L[${b + 1}],m=L[${b + 3}];float bent=L[${b + 6}].w;if(bent>1.5&&bent<2.5)p-=L[${b + 4}].yz;p=space(bent,L[${b + 7}],p);p-=k.zw;vec2 q=vec2(dot(p,k.xy),dot(p,vec2(-k.y,k.x)))/h.y;q.y/=h.z;float s=h.y*px,d=1.,tone=0.,big=0.;int ka=int(m.z)%8,kb=int(m.z)/8%8;bool much=m.z>=64.,four=m.w>.501;
  hair=.8/s;float row=four?floor(q.y):floor(q.y+.5);int more=four?2:1;
  for(int j=0;j<more;j++){float y=row+float(j);if(four&&abs(q.y-y)*h.z>m.w)continue;float x=q.x-h.w*mod(y,2.),i0=four?floor(x):floor(x+.5);
    for(int i=0;i<more;i++){float at=i0+float(i);if(four&&abs(x-at)>m.w)continue;ivec2 c=ivec2(at,y);vec4 v=cell${i}(c,0);if(v.x<=0.)continue;
      vec2 e=vec2(x-at,(q.y-y)*h.z);vec4 w=vec4(0);if(much){w=cell${i}(c,1);e.y-=clamp(e.y,-w.y,w.y);}
      e=vec2(dot(e,v.yz),dot(e,vec2(-v.z,v.y)));
      float f=form(ka,e,v.x);if(ka!=kb&&v.w>0.)f=mix(f,form(kb,e,v.x),v.w);f-=(w.z+smoothstep(.7,.76,v.x))/s;
      if(f<d){d=f;big=v.x;tone=w.x;}
    }}
  if(bent>.5)return vec2(clamp(.5-d/max(length(vec2(dFdx(d),dFdy(d))),1e-5),0.,1.),tone);
  return vec2(clamp(.5-d*s,0.,1.)*clamp(big*s*2.,0.,1.),tone);
}
vec2 bands${i}(vec2 p,float px,bool ring){
  vec4 h=L[${b}],k=L[${b + 1}],n=L[${b + 7}];float bent=L[${b + 6}].w;if(!ring){if(bent>1.5&&bent<2.5)p-=L[${b + 4}].yz;p=space(bent,n,p);}p-=k.zw;float s=h.y*px,x=(ring?length(p):dot(p,k.xy))/h.y;if(bent>4.5)return deep(p,k.zw,n,cell${i}(ivec2(1,0),0).x,cell${i}(ivec2(1,0),1).z);if(bent>3.5)x=cone(p/h.y,n.xy);if(bent>.5)s=1./max(length(vec2(dFdx(x),dFdy(x))),1e-4);
  float id=floor(x+.5);ivec2 c=ivec2(id,0);vec4 v=cell${i}(c,0),w=cell${i}(c,1);if(v.x<=0.)return vec2(0);
  float d=abs(x-id)-v.x-smoothstep(.46,.5,v.x)*max(.02,1./s);
  if(ring&&w.y<3.14){float g=mod(atan(p.y,p.x)-v.y,TAU);g=min(g,TAU-g);d=max(d,(g-w.y)*x);}
  return vec2(clamp(.5-d*s,0.,1.)*max(clamp(v.x*s*2.,0.,1.),smoothstep(.46,.5,v.x)),w.x);
}
${more(i, b)}void lay${i}(vec2 p,float px,inout vec3 g,inout vec3 ink,inout vec3 col,inout float m){
  float hatch=L[${b + 5}].w,mode=L[${b}].x,how=L[${b + 3}].y;vec2 v=${more(i, b) ? `mode>2.5?marks${i}(p,px):` : ''}mode<.5?lattice${i}(p,px):bands${i}(p,px,mode>1.5);vec4 z=L[${b + 4}];if(z.x>0.)v.x=min(v.x,clamp(.5-(length(p-z.yz)-z.x)*px,0.,1.));
  if(hatch>0.){float f=abs(fract((p.x+p.y)*.70710678/hatch)-.5)-.25;v.x=min(v.x,clamp(.5-f*hatch*px,0.,1.));}
  vec3 tone=v.y>0.?mix(L[${b + 5}].xyz,L[${b + 6}].xyz,v.y):L[${b + 5}].xyz;
  if(how<.5){g=col;ink=tone;m=v.x;}else if(how<1.5)m=m+v.x-2.*m*v.x;else m=max(m,v.x);col=mix(g,ink,m);
}`;
/** `more`: another kind of layer, 3 (more.ts). */
export const SHADER = (more: (i: number, b: number) => string = () => '') => /* glsl */`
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
  if(k==5)return max(length(q)-r,-q.y-hair);
  return abs(q.x)*.5+abs(q.y)*.8660254-r*.5;
}
// Flat forms in a space that is not flat. 1: a ball under the plane lifts it  2: the plane goes round a ball  3: the plane is a sheet with waves
vec2 space(float k,vec4 n,vec2 p){
  if(k<.5||k>3.5)return p;
  if(k<1.5){vec2 q=p-n.xy;float r=length(q)/n.z;if(r>=1.||r<1e-4)return p;return n.xy+q*mix(1.,(.5*asin(r)*.6366198+.5*(1.-sqrt(1.-r*r)))/r,n.w);}
  if(k<2.5){vec2 q=vec2(p.x*cos(n.z)+p.y*sin(n.z),p.y*cos(n.z)-p.x*sin(n.z))/n.x;float z=sqrt(max(0.,1.-dot(q,q))),c=cos(n.y),s=sin(n.y);vec3 v=vec3(q.x,q.y*c-z*s,q.y*s+z*c);return n.x*vec2(atan(v.x,v.z),asin(clamp(v.y,-1.,1.)));}
  return p+vec2(n.x*sin(TAU*(p.y*n.y+p.x*n.z-n.w)),0);
}
// circles in circles whose middles stand on a line: 4, a cone from above. A corridor to the point c: 5
float cone(vec2 p,vec2 l){float a=1.-dot(l,l),b=dot(p,l);return (sqrt(b*b+a*dot(p,p))-b)/a;}
// the walls and the floor are two sets of bands, half a step apart; a plain end closes it
float strip(float x,float r){float f=abs(x-floor(x+.5))-r,w=max(length(vec2(dFdx(x),dFdy(x))),1e-4);return clamp(.5-(f-smoothstep(.46,.5,r)*max(.02,w))/w,0.,1.)*max(clamp(r*2./w,0.,1.),smoothstep(.46,.5,r));}
vec2 deep(vec2 p,vec2 c,vec4 n,float r,float end){
  vec2 w=n.xy,a=vec2(p.x/((p.x<0.?-w.x:w.x)-c.x),p.y/((p.y<0.?-w.y:w.y)-c.y));float d=max(a.x,a.y),e=a.x-a.y,s=max(length(vec2(dFdx(e),dFdy(e))),1e-5),q=.13*end;
  float o=mix(strip(n.z/max(a.y,.02)-n.w,r),strip(n.z/max(a.x,.02)-n.w+.5,r),clamp(e/s+.5,0.,1.)),b=max(length(vec2(dFdx(d),dFdy(d))),1e-5);
  o=mix(o,0.,clamp((.16*end-d)/b+.5,0.,1.)*step(1e-4,end));float z=clamp((q-d)/b+.5,0.,1.)*step(1e-4,end);return vec2(max(o,z),z);
}
${[0, 1, 2].map(i => ONE(i, i * SIZE, more)).join('')}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-corner-res*.5)/px;vec3 g=ground,col=ground,ink=vec3(0);float m=0.;
  ${[0, 1, 2].map(i => `if(count>${i})lay${i}(p,px,g,ink,col,m);`).join('\n  ')}
  o=vec4(col,1);
}`;
