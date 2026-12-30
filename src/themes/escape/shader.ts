// What lies over the drawing. It comes as a texture (`A`, its first line is the top); here a hand and a sound bend it, and the bars of a door lie over it. With none of them each point is the point of the drawing.
/** vec4 of numbers. 0: nothing that is drawn, how near, the line, the row of the table  1: the colour of a door, how hard the last blow was  2: its age, middle, high, the life of the scene  3: the moment, the join, the frame, how close (for the tests)  4: how far each door is: cover, clear, lines, one */
export const SIZE = 5;
/** Bars in the height of a picture. */ const BARS = 9;
export const SHADER = /* glsl */`uniform sampler2D A;
void main(){
  float px=min(res.x,res.y);vec2 q=gl_FragCoord.xy-corner,p=(q-res*.5)/px,was=p;
  float m=min(res.x,res.y),life=L[2].w,push=L[1].w*exp(-L[2].x*3.);
  // a blow goes out from the middle as a ring in water
  if(push>.004){float d=length(p),r=(d-L[2].x*1.3)/.11;p-=p/max(d,.001)*push*.045*exp(-r*r)*min(1.,d*6.);}
  if(L[2].y>.004)p+=L[2].y*.024*vec2(sin(p.y*5.+life*.9),sin(p.x*4.-life*.7));
  if(L[2].z>.004)p+=L[2].z*.0045*vec2(sin(p.y*64.+life*7.),sin(p.x*58.-life*6.));
  vec3 c=p==was?texelFetch(A,ivec2(q.x,res.y-q.y),0).rgb:texture(A,vec2(p.x*m/res.x+.5,.5-p.y*m/res.y)).rgb;
  vec4 D=L[4];float all=D.x+D.y+D.z;
  if(all>0.){
    float y=q.y/res.y*${BARS}.,i=floor(y),f=y-i,high=res.y/${BARS}.,k=clamp(all*1.7-.7*i/${BARS - 1}.,0.,1.);k=k*k*(3.-2.*k);
    if(k>0.){
      if(D.z==0.)c=mix(c,D.x>0.?L[1].rgb:ground,k>=1.?1.:clamp((k-f)*high+.5,0.,1.));
      else{c=mix(c,ground,k>=1.?1.:clamp((f-1.+k*.5)*high+.5,0.,1.));c=mix(c,L[1].rgb,clamp((k*.5-f)*high+.5,0.,1.));}
    }
  }
  // the picture is closed to a disc, and its rings grow until it is full
  if(D.w>0.){
    float d=length(q-res*.5)/px,far=length(res)*.5/px,k=D.w*D.w*(3.-2.*D.w),r=mix(far+.01,.3,k),g=clamp(D.w*2.-1.,0.,1.);g=g*g*(3.-2.*g);
    float f=fract(d/.06);if(g>0.)c=mix(c,L[1].rgb,g>=1.?1.:clamp((g-f)*.06*px+.5,0.,1.));
    c=mix(c,ground,clamp((d-r)*px+.5,0.,1.));
  }
  o=vec4(c,1);
}`;
