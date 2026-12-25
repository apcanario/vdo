// The shader of the theme: at most three layers of flat forms, each edge from a signed distance. `layer.ts` says what the numbers mean.
export const SIZE = 15, LAYERS = 3;
export const SHADER = /* glsl */`
const float TAU=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 c,float s){uvec2 q=uvec2(ivec2(c)+4096)*uvec2(1597334673u,3812015801u);uint n=(q.x^q.y^uint(s*4096.))*1597334673u;n^=n>>15;n*=2246822519u;n^=n>>13;return float(n>>8)/16777216.;}
float box(vec2 q,float r){vec2 d=abs(q)-r;return max(d.x,d.y);}
float tri(vec2 p,float r){float h=r*1.347,k=1.7320508;p.x=abs(p.x)-h;p.y+=h/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)*.5;p.x-=clamp(p.x,-2.*h,0.);return -length(p)*sign(p.y);}
float form(int k,vec2 q,float r){
  if(k==0)return length(q)-r;
  if(k==1)return tri(q,r);
  if(k==2)return box(q,r);
  if(k==3)return max(length(q+r)-2.*r,box(q,r));
  if(k==4)return max(box(q,r),(q.x+q.y)*.70710678);
  if(k==5)return max(length(q)-r,-q.y-.002);
  return max(length(q+r)-2.*r,length(q-r)-2.*r);
}
// how a cell stands, in quarter turns, by its place
float stand(int k,vec2 c){
  if(k==0)return 0.;
  vec2 m=mod(c,2.);float s=c.x+c.y;
  if(k==1)return m.x<.5?(m.y<.5?2.:1.):(m.y<.5?3.:0.);
  if(k==2)return mod(s,2.)*2.;
  if(k==3)return m.y*2.;
  if(k==4)return floor(hash(c,3.)*4.);
  if(k==5)return mod(s,4.);
  if(k==6)return m.x<.5?(m.y<.5?0.:3.):(m.y<.5?1.:2.);
  return m.x;
}
float ease(float t){return t*t*t*(t*(t*6.-15.)+10.);}
// when a cell goes, 0 first and 1 last
float turnOf(int b,vec2 c,vec2 cell){
  vec4 s=L[b+3];vec2 e=res/min(res.x,res.y)*.5;float t;
  if(s.y<.5){t=dot(c,s.zw)/(dot(abs(s.zw),e)+1e-5)*.5+.5;}
  else if(s.y<1.5)t=length(c-s.zw)/length(e+abs(s.zw));
  else t=hash(cell,9.);
  return ease(clamp(L[b+2].w*(1.+s.x)-s.x*clamp(t,0.,1.),0.,1.));
}
float field(int b,vec2 c){
  vec4 f=L[b+4],g=L[b+5];float v;
  if(f.x<1.5)v=.5-.5*cos(TAU*(dot(c,f.yz)/g.x-f.w));
  else if(f.x<2.5)v=clamp(dot(c,f.yz)/g.x+f.w,0.,1.);
  else if(f.x<3.5){vec2 q=(c-L[b+6].yz)/g.x;float z=sqrt(max(0.,1.-dot(q,q)));v=1.-clamp(dot(vec3(q,z),normalize(vec3(f.yz,f.w))),0.,1.);}
  else v=.5-.5*cos(TAU*(length(c-f.yz)/g.x-f.w));
  return mix(g.y,g.z,v);
}
// the radius (or half width) of a cell now, and how much of the accent it has
vec2 much(int b,vec2 c,vec2 cell,float e){
  vec4 a=L[b+7],z=L[b+10],a2=L[b+8],z2=L[b+11];float r=mix(a.x,z.x,e),m=mix(a2.x,z2.x,e);
  if(L[b+4].x>.5&&m>0.)r=mix(r,field(b,c),m);
  r*=1.+mix(a2.z,z2.z,e)*ears.x+mix(a2.w,z2.w,e)*ears.y*hash(cell,5.);
  float t=mix(a2.y,z2.y,e);if(t>0.)t*=1.-step(L[b+14].w,hash(cell,L[b+13].w));
  return vec2(r,t);
}
vec2 lattice(int b,vec2 p,float px){
  vec4 h=L[b],k=L[b+1];mat2 back=rot(k.x);p=(p-k.yz)*back;vec2 q=p/h.y;q.y/=h.z;float d=1e3,tone=0.,near=1e3,big=0.;
  int ka=int(L[b+9].x),kb=int(L[b+12].x),pa=int(L[b+9].y),pb=int(L[b+12].y);bool one=k.w>.5;vec2 at=floor(q);
  for(int j=0;j<2;j++){float row=at.y+float(j),odd=mod(row,2.),sh=h.w*odd+L[b+2].x*(odd*2.-1.),x=q.x-sh,i0=floor(x);
    for(int i=0;i<2;i++){vec2 cell=vec2(i0+float(i),row);if(one&&(cell.x!=0.||cell.y!=0.))continue;
      vec2 s=vec2(x-cell.x,(q.y-row)*h.z),c=back*(vec2(cell.x+sh,row*h.z)*h.y)+k.yz;float e=turnOf(b,c,cell);vec2 m=much(b,c,cell,e);float r=m.x;if(r<=0.)continue;
      float l=mix(L[b+7].w,L[b+10].w,e);if(l>0.)s.y-=clamp(s.y,-l*h.z,l*h.z);
      float w=mix(L[b+7].y,L[b+10].y,e);if(pa+pb>0){float u=stand(pa,cell),v=stand(pb,cell);v=u+mod(v-u+1.5,4.)-1.5;w+=mix(u,v,e)*TAU*.25;}
      if(w!=0.)s=s*rot(w);
      float f=form(ka,s,r);if(ka!=kb&&e>0.)f=mix(f,form(kb,s,r),e);
      float o=mix(L[b+7].z,L[b+10].z,e);if(o>0.)f=max(f,-form(e<.5?ka:kb,s,r*o));
      f-=mix(ka>1&&ka<5?1.:0.,kb>1&&kb<5?1.:0.,e)*.5/(h.y*px); // tiles that touch leave no hair of the ground between them
      // the accent goes and comes as a ring that closes: a flat colour never fades through another
      if(f<d){d=f;big=r;tone=m.y>.995?1.:m.y<.005?0.:clamp((length(s)-(1.-m.y)*r*1.7)*h.y*px+.5,0.,1.);}
    }}
  return vec2(clamp(.5-d*h.y*px,0.,1.)*clamp(big*h.y*px*2.,0.,1.),tone);
}
vec2 bands(int b,vec2 p,float px,bool ring){
  vec4 h=L[b],k=L[b+1];mat2 back=rot(k.x);p-=k.yz;float x=ring?length(p)/h.y-L[b+2].x:dot(p,back*vec2(1,0))/h.y,id=floor(x+.5);if(ring&&id<0.)id=0.;if(ring&&id<.5&&mix(L[b+9].z,L[b+12].z,.5)<3.14&&L[b+2].w<=0.)return vec2(0);
  vec2 cell=vec2(id,0),c=ring?vec2((id*h.y)/.9-.5,0):back*vec2(id*h.y,0)+k.yz;float e=turnOf(b,c,cell);vec2 m=much(b,c,cell,e);if(m.x<=0.)return vec2(0);
  float d=abs(x-id)-m.x-smoothstep(.46,.5,m.x)*max(.02,1./(h.y*px));
  if(ring){float arc=mix(L[b+9].z,L[b+12].z,e);if(m.y>.005&&m.y<.995)m.y=step(fract(length(p)/h.y-L[b+2].x+.5)-.5,m.x*(2.*m.y-1.));if(arc<3.14){float odd=mod(id,2.)*2.-1.,w=mix(L[b+7].y,L[b+10].y,e)*odd+hash(cell,L[b+9].w)*TAU+k.x,g=atan(p.y,p.x)-w;g=abs(mod(g+TAU*.5,TAU)-TAU*.5);d=max(d,(g-arc)*length(p)/h.y);}}
  return vec2(clamp(.5-d*h.y*px,0.,1.)*clamp(m.x*h.y*px*2.,0.,1.),m.y);
}
void main(){
  float px=min(res.x,res.y);vec2 p=(gl_FragCoord.xy-res*.5)/px;vec3 g=ground,col=ground,ink=vec3(0);float m=0.;
  for(int i=0;i<count;i++){int b=i*SIZE;float mode=L[b].x;vec2 v=mode<.5?lattice(b,p,px):bands(b,p,px,mode>1.5);
    vec4 z=L[b+6];if(z.x>0.)v.x=min(v.x,clamp(.5-(length(p-z.yz)-z.x*(1.+z.w*ears.x))*px,0.,1.));
    float op=L[b+2].z;vec3 tone=mix(L[b+13].xyz,L[b+14].xyz,v.y);
    if(op<.5){g=col;ink=tone;m=v.x;}else if(op<1.5)m=m+v.x-2.*m*v.x;else m=max(m,v.x);
    col=mix(g,ink,m);
  }
  o=vec4(col,1);
}`;
