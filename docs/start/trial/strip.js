/* The huge strip: the scale of proposal 1 ("One scale", ../../suite/source/p1-screens.js), brought back.
   Same behaviour: 1 to 1 under the finger, a flick runs out softly, pictures of the value stand on the strip, the options slide past the needle.
   New: it can stand upright (tablet), a step can be switched on or off (any mix), and a strip can be a playing surface.
   A word: {k,name,min,max,unit,sub,tk,every,get,set,say,pic,fig,home,range,lock,toggle,pad} */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEP={unit:78,sub:8,tk:n=>n%8===0?2:n%4===0?1:0,every:1,step:true},NUM={unit:8,sub:1,tk:n=>n%10===0?2:n%5===0?1:0,every:10,min:0,max:100,fig:true},FONT='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const PLANE='#ff6b6b',MARK='#1a0a0a',INK='#f3f3f4',SHUT='#3a2a2c';
class Scale{
 constructor(o){this.o=o;this.words=[];this.pos=0;this.cur=0;this.swell=.3;this.push=0;this.bump=0;this.rects=[];this.locked=new Set();
  const b=this.box=document.createElement('div');b.className='inst';this.cv=document.createElement('canvas');this.line=document.createElement('div');this.line.className='line';this.rule=document.createElement('div');this.rule.className='rule';b.append(this.cv,this.line,this.rule);this.rule.tabIndex=0;this.rule.setAttribute('role','slider');this.rule.dataset.t='strip';this.line.dataset.t='options';this.line.setAttribute('role','group');this.line.setAttribute('aria-label','What the strip sets');
  this.g=this.cv.getContext('2d');this.ro=new ResizeObserver(()=>this.size());this.ro.observe(b);this.bind();}
 get V(){return !!this.o.upright;}
 get word(){return this.words[this.cur];}
 get busy(){return !!(this.held||this.h||this.spin||this.slide);}
 say(x){this.o.log&&this.o.log(x);}
 rng(w){return {lo:w.min,hi:w.max,...(w.range?w.range():{})};}
 size(){const b=this.box,w=b.clientWidth,h=b.clientHeight;if(!w||!h)return;this.W=w;this.H=h;this.dpr=Math.min(3,window.devicePixelRatio||1);this.cv.width=w*this.dpr;this.cv.height=h*this.dpr;if(this.V){this.O=w-(this.R=Math.min(132,w*.46));this.L=h;}else{this.R=Math.min(124,h*.62);this.O=h-this.R;this.L=w;}
  const s=this.rule.style,l=this.line.style;if(this.V){s.cssText=`${this.o.left?'left':'right'}:0;top:0;bottom:0;width:${this.R}px`;l.cssText=`${this.o.left?'right':'left'}:0;top:0;bottom:0;width:${this.O}px`;}else{s.cssText=`left:0;right:0;bottom:0;height:${this.R}px`;l.cssText=`left:0;right:0;top:0;height:${this.O}px`;}
  this.touch();this.draw();}
 touch(){const w=this.word;this.rule.style.touchAction=w&&w.pad?'none':this.V?'pan-x':'pan-y';this.line.style.touchAction=this.V?'pan-x':'pan-y';}
 set(words,k){const s=this.spin;if(s)this.end();this.words=words;this.cur=Math.max(0,words.findIndex(w=>w.k===k));this.pos=this.cur;this.slide=this.jump=null;this.line.replaceChildren(...words.map((w,i)=>{const b=document.createElement('button');b.type='button';b.textContent=w.name;b.dataset.t='option '+w.name;b.addEventListener('click',e=>{if(e.detail===0)this.choose(i);});return b;}));this.touch();this.aria();this.kick();}
 /* ---- drawing ---- */
 at(v,p,u,off){const c=this.L/2+(off||0);return this.V?c-(v-p)*u:c+(v-p)*u;}
 bar(a,c,wa,wc){const g=this.g,x0=this.o.left&&this.V?0:this.V?this.W-this.R:0;if(this.V)g.fillRect(this.o.left?this.R-c-wc:x0+c,a,wc,wa);else g.fillRect(a,this.O+c,wa,wc);}
 draw(){const g=this.g;if(!this.W||!this.words.length)return;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.clearRect(0,0,this.W,this.H);g.fillStyle=SHUT;this.bar(0,0,this.L,this.R);
  const n=this.words.length-1,q=clamp(this.pos,0,n),j=this.jump||{a:Math.floor(q),b:Math.ceil(q)},u=j.a===j.b?0:(this.pos-j.a)/(j.b-j.a),s=Math.sign(j.b-j.a);
  this.ruler(this.words[j.a],-u*s*(this.L+24));if(j.a!==j.b)this.ruler(this.words[j.b],(1-u)*s*(this.L+24));
  g.fillStyle=INK;const c=this.L/2;if(!this.word.pad||this.busy===false){const d=(this.word.step?22:30)+13*(calm()?.2:this.swell)+this.bump;if(!this.word.pad){this.bar(c-2,-0,4,d);if(this.V){const x=this.o.left?this.R:this.W-this.R-54;g.fillRect(x,c-2,54,4);}else g.fillRect(c-2,this.O-60,4,60);}}
  this.V?this.column():this.row();}
 ruler(w,off){if(!w)return;const g=this.g,r=this.rng(w),p=w.p??w.get(),u=w.unit,X=v=>this.at(v,p,u,off);
  if(w.pad){g.fillStyle=PLANE;this.bar(off||0,0,this.L,this.R);g.fillStyle=MARK;w.pad.draw(g,this,off||0);return;}
  const endPad=w.step?u*.56:34;let a=X(this.V?r.hi:r.lo)-(r[this.V?'byHi':'byLo']?7:endPad),b=X(this.V?r.lo:r.hi)+(r[this.V?'byLo':'byHi']?7:endPad);a=Math.max(-2,a);b=Math.min(this.L+2,b);if(b<=a)return;
  g.fillStyle=PLANE;this.bar(a,0,b-a,this.R);g.save();g.beginPath();if(this.V)g.rect(0,a,this.W,b-a);else g.rect(a,0,b-a,this.H);g.clip();g.fillStyle=MARK;
  const v1=(this.L/2+Math.abs(off)+60)/u,n0=Math.ceil(Math.max(r.lo,p-v1)*w.sub),n1=Math.floor(Math.min(r.hi,p+v1)*w.sub),bell=d=>Math.exp(-d*d/2600),k=calm()?.2:this.swell;
  for(let n=n0;n<=n1;n++){const x=X(n/w.sub),l=w.tk(n),t=[1.25,1.25,2.5][l],home=w.home!==undefined&&Math.abs(n/w.sub-w.home)<1e-6&&Math.round(w.get())!==w.home;this.bar(x-(home?2:t/2),0,home?4:t,[10,18,27][l]*(1+.55*k*bell(x-this.L/2))*(w.step?.72:1)*(home?1.4:1));}
  const e=w.every;for(let v=Math.ceil(Math.max(r.lo,p-v1)/e)*e;v<=Math.min(r.hi,p+v1);v+=e){const x=X(v),z=lerp(.84,1.06,bell((x-this.L/2)*.8)),h=this.V?64:this.R-46,cc=this.V?26+(this.R-26)/2:30+(this.R-38)/2;g.save();g.fillStyle=g.strokeStyle=MARK;g.textBaseline='alphabetic';const px=this.V?(this.o.left?this.R-cc:this.W-this.R+cc):x,py=this.V?x:this.O+cc;w.pic&&w.pic(g,v,px,py,h,z,Math.round(w.now??w.get())===v);g.restore();}
  g.restore();
  for(const [by,v,d] of [[r.byLo,r.lo,-1],[r.byHi,r.hi,1]])if(by){const x=X(v);if(x<-30||x>this.L+30)continue;const near=Math.abs(this.push)>1?1:clamp(1-(Math.abs(v-p)*u-40)/16,0,1);if(!near||off)continue;g.globalAlpha=near;g.fillStyle=INK;g.font=`15px ${FONT}`;const t=(by.up?'Raise ':'Lower ')+by.name+' first';if(this.V){g.textAlign='center';g.fillText(t,this.o.left?this.R/2:this.W-this.R/2,x-d*22,this.R-8);}else{g.textAlign=d>0?'left':'right';g.fillText(t,x+d*14,this.O+this.R-20);}g.globalAlpha=1;}}
 val(w,own){if(w.sw)return '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0';const v=Math.round(w.now??w.get());return w.say?w.say(v):String(v);}
 fit(t,s,room,wt=''){const g=this.g;g.font=`${wt}${s}px ${FONT}`;const m=g.measureText(t).width;return m>room?s*room/m:s;}
 row(){const g=this.g,base=this.O-17,W=this.W;g.textBaseline='alphabetic';g.textAlign='left';let x=0;const it=this.words.map((w,i)=>{const e=ease(Math.max(0,1-Math.abs(i-this.pos))),free=W/2-20-(w.lock?22:0),big=this.fit(w.name,29,free),s=lerp(17,big,e);g.font=`${s}px ${FONT}`;const ww=g.measureText(w.name).width,t=w.pad?'':this.val(w),vb=w.sw?36:t?this.fit(t,w.fig?54:29,W/2-22,'600 '):0,vs=lerp(17,vb,e);g.font=`600 ${vs}px ${FONT}`;const vw=w.sw?vs*2.45*e:t?g.measureText(t).width*e:0,lw=w.lock&&this.locked.has(w.lock)?lerp(17,22,e):0,gap=t?22*e:0,q={x,lw,ww,s,gap,vw,vs,e,t,axis:x+lw+ww+gap/2*(t?1:0)-(t?0:ww/2)};x+=lw+ww+gap+vw+26;return q;});
  const n=it.length-1,q=clamp(this.pos,0,n),a=Math.floor(q),b=Math.min(n,a+1),off=W/2-lerp(it[a].axis,it[b].axis,q-a)-(this.pos-q)*60;
  this.rects=it.map((t,i)=>{const X=t.x+off,wd=t.lw+t.ww+t.gap+t.vw;if(X<W&&X+wd>0){if(t.lw)this.lockIcon(X,base,lerp(13,17,t.e));g.fillStyle=INK;g.globalAlpha=lerp(.82,1,t.e);g.font=`${t.s}px ${FONT}`;g.fillText(this.words[i].name,X+t.lw,base);if(t.t&&t.e>.02){g.globalAlpha=t.e;g.font=`600 ${t.vs}px ${FONT}`;this.words[i].sw?this.sw(this.words[i],X+t.lw+t.ww+t.gap,base,t.vs):g.fillText(t.t,X+t.lw+t.ww+t.gap,base);}g.globalAlpha=1;}return {a:X,b:X+wd};});this.buttons();}
 column(){const g=this.g,E=this.o.left?this.R+14:this.O-14,al=this.o.left?'left':'right',c=this.L/2;g.textAlign=al;g.textBaseline='alphabetic';this.rects=this.words.map((w,i)=>{const d=i-this.pos,e=ease(Math.max(0,1-Math.abs(d))),y=c+d*48+Math.sign(d)*Math.min(1,Math.abs(d))*26;const nm=this.fit(w.name,26,this.O-24),s=lerp(17,nm,e);if(y>14&&y<this.L-16){g.globalAlpha=lerp(.82,1,e);g.fillStyle=INK;g.font=`${s}px ${FONT}`;g.fillText(w.name,E,y-lerp(-5,13,e));if(w.lock&&this.locked.has(w.lock)){const m=g.measureText(w.name).width;this.lockIcon(this.o.left?E+m+6:E-m-22,y-lerp(-5,13,e),15);}
   if(e>.02&&!w.pad){const t=this.val(w),vs=this.fit(t,w.fig?46:27,this.O-24,'600 ');g.globalAlpha=e;g.font=`600 ${vs}px ${FONT}`;w.sw?this.sw(w,this.o.left?E:E-vs*2.5,y+12+vs*.78,vs):g.fillText(t,E,y+12+vs*.78);}g.globalAlpha=1;}return {a:y-24,b:y+24};});this.buttons();}
 buttons(){[...this.line.children].forEach((b,i)=>{const r=this.rects[i];if(this.V){b.style.cssText=`left:0;right:0;top:${r.a}px;height:48px`;}else{const w=Math.max(44,r.b-r.a);b.style.cssText=`left:${(r.a+r.b-w)/2}px;width:${w}px;bottom:0;height:52px`;}});}
 sw(w,x,base,s){const g=this.g,q=s*.74;(w.sw(Math.round(w.now??w.get()))||[]).forEach((c,i)=>{g.fillStyle=c;g.fillRect(x+i*q*1.15,base-q,q,q);g.strokeStyle=INK;g.lineWidth=1;g.strokeRect(x+i*q*1.15+.5,base-q+.5,q-1,q-1);});g.fillStyle=INK;}
 lockIcon(x,y,s){const g=this.g;g.save();g.translate(x,y);g.scale(s/16,s/16);g.fillStyle=g.strokeStyle=INK;g.lineWidth=1.9;g.beginPath();g.moveTo(4,-9);g.lineTo(4,-11.5);g.arc(8,-11.5,4,Math.PI,0);g.lineTo(12,-9);g.stroke();g.fillRect(1.5,-9,13,9.5);g.restore();}
 /* ---- motion ---- */
 kick(){if(!this.raf&&!this.o.still)this.raf=requestAnimationFrame(t=>this.frame(t));else if(this.o.still)this.draw();}
 frame(now){this.raf=0;if(!this.box.isConnected)return;const dt=Math.min(50,now-(this.last||now));this.last=now;let more=false;const go=this.held?1:.3;
  if(Math.abs(this.swell-go)>.01){this.swell+=(go-this.swell)*(1-Math.exp(-dt/70));more=true;}else this.swell=go;
  if(this.bump>.2){this.bump*=Math.exp(-dt/60);more=true;}else this.bump=0;
  if(this.spin){const s=this.spin,w=s.w;w.p=s.to+(w.p-s.to)*(calm()?0:Math.exp(-dt/s.tau));if(Math.abs(w.p-s.to)*w.unit<.35){w.p=s.to;this.spin=null;if(!s.quiet)this.put(w);this.settle(w);}else{if(!s.quiet)this.put(w);more=true;}}
  if(this.slide){this.pos=this.slide.to+(this.pos-this.slide.to)*(calm()?0:Math.exp(-dt/75));if(Math.abs(this.pos-this.slide.to)<.004){this.pos=this.slide.to;this.slide=this.jump=null;this.arrive();}else more=true;}
  const w=this.word;if(w&&w.anim&&!calm())more=true;this.draw();if(more||this.held)this.kick();else this.last=0;}
 put(w){const r=this.rng(w),v=Math.round(clamp(w.p,r.lo,r.hi));if(v!==w.now){const old=w.now;w.now=v;if(old!==undefined&&w.tk(v*w.sub)===2){this.bump=calm()?0:9;navigator.vibrate&&navigator.vibrate(w.step?8:4);}w.set(v);this.aria();}}
 begin(w){if(w.now===undefined){w.now=w.from=Math.round(w.get());w.p??=w.now;this.o.before&&this.o.before(w);}}
 settle(w){const m=w.now!==undefined&&w.now!==w.from,v=w.now;w.now=undefined;w.p=undefined;if(m){this.say('strip '+w.name+' = '+(w.say?w.say(v):v));}this.o.after&&this.o.after(w,m);this.aria();this.kick();}
 end(){const s=this.spin;if(!s)return;this.spin=null;s.w.p=s.to;if(!s.quiet)this.put(s.w);this.settle(s.w);}
 glide(w,to,tau=110,quiet){const r=this.rng(w);w.p??=w.get();this.spin={w,to:clamp(Math.round(to),r.lo,r.hi),tau,quiet};if(this.o.still){this.end();}this.kick();}
 arrive(){this.cur=Math.round(clamp(this.pos,0,this.words.length-1));this.pos=this.cur;this.touch();this.aria();this.say('option '+this.word.name);this.o.chosen&&this.o.chosen(this.word);this.kick();}
 choose(i){this.end();if(typeof i==='string')i=this.words.findIndex(w=>w.k===i);if(i<0)return;if(Math.abs(i-this.pos)>1)this.jump={a:Math.round(clamp(this.pos,0,this.words.length-1)),b:i};this.cur=i;this.slide={to:i};this.kick();}
 follow(old){const w=this.word;if(w&&old!==undefined&&old!==w.get()&&!w.pad){w.p=old;this.glide(w,w.get(),80,true);}else this.kick();}
 aria(){const w=this.word,r=this.rule;if(!w)return;if(w.pad){r.setAttribute('aria-label',w.name);return;}const q=this.rng(w);r.setAttribute('aria-label',w.name);r.setAttribute('aria-valuemin',q.lo);r.setAttribute('aria-valuemax',q.hi);r.setAttribute('aria-valuenow',w.now??Math.round(w.get()));r.setAttribute('aria-valuetext',w.sw&&w.say?w.say(w.now??Math.round(w.get())):this.val(w));}
 bind(){const z=()=>this.o.zoom?this.o.zoom():1,m=e=>(this.V?-e.clientY:e.clientX)/z(),rel=e=>{const b=this.rule.getBoundingClientRect();return [(this.V?e.clientY-b.top:e.clientX-b.left)/z(),(this.V?e.clientX-b.left:e.clientY-b.top)/z()];};let d=null;const R=this.rule;
  R.addEventListener('pointerdown',e=>{if(d)return;R.setPointerCapture(e.pointerId);if(this.slide){this.pos=this.slide.to;this.slide=this.jump=null;this.arrive();}const w=this.word;if(w.pad){this.held=true;d={id:e.pointerId,pad:1};w.pad.down(...rel(e).map((v,i)=>v/(i?this.R:this.L)));this.kick();return;}
   const run=this.spin&&this.spin.w===w,at=w.p;if(run){this.spin=null;this.settle(w);w.p=at;}else this.end();w.p??=w.get();d={run,id:e.pointerId,x:m(e),x0:m(e),w,p:w.p,v:0,t:e.timeStamp,far:0};this.held=true;this.kick();});
  R.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;if(d.pad){this.word.pad.move(...rel(e).map((v,i)=>v/(i?this.R:this.L)));this.kick();return;}const x=m(e),dx=x-d.x,dt=Math.max(1,e.timeStamp-d.t);d.far=Math.max(d.far,Math.abs(x-d.x0));if(d.far<4&&d.w.now===undefined)return;this.begin(d.w);d.x=x;d.t=e.timeStamp;d.v=lerp(d.v,-dx/dt,1-Math.exp(-dt/40));d.p-=dx/d.w.unit;const r=this.rng(d.w),q=clamp(d.p,r.lo,r.hi);this.push=(d.p-q)*d.w.unit;d.w.p=q+Math.sign(this.push)*26*(1-Math.exp(-Math.abs(this.push)/80))/d.w.unit;if(Math.abs(this.push)>200)d.p=q+Math.sign(this.push)*200/d.w.unit;this.put(d.w);this.kick();});
  const up=e=>{if(!d||e.pointerId!==d.id)return;const k=d;d=null;this.held=false;this.push=0;if(k.pad){this.word.pad.up();this.say('play '+this.word.name);return this.kick();}const {w,far,v,run}=k,stale=e.timeStamp-k.t>80,cancel=e.type==='pointercancel';
   if(far<6&&(run||cancel)){this.begin(w);return this.glide(w,w.p,60);}
   if(far<6){const a=rel(e)[0]-this.L/2,dx=(this.V?-a:a)/w.unit;this.begin(w);let to=Math.round(w.get()+dx);if(!w.step&&Math.abs(to-Math.round(to/w.every)*w.every)*w.unit<26)to=Math.round(to/w.every)*w.every;const r=this.rng(w);to=clamp(to,r.lo,r.hi);this.say('tap strip '+w.name);if(w.toggle){w.toggle(to);this.say('toggle '+w.name+' '+to);}return this.glide(w,to,90);}
   this.begin(w);const tau=w.step?130:230,r=this.rng(w),to=clamp(w.p+(stale||cancel?0:v*tau/w.unit),r.lo,r.hi);this.glide(w,to,stale?80:tau*(Math.abs(to-w.p)*w.unit<20?.45:1));};
  R.addEventListener('pointerup',up);R.addEventListener('pointercancel',up);
  R.addEventListener('keydown',e=>{const w=this.word;if(!w||w.pad)return;const by={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,PageUp:w.every,PageDown:-w.every}[e.key];if((e.key===' '||e.key==='Enter')&&w.toggle){e.preventDefault();w.toggle(w.get());return this.kick();}if(!by)return;e.preventDefault();this.end();const r=this.rng(w);this.begin(w);this.glide(w,clamp(w.get()+by,r.lo,r.hi),60);});
  let h=null;const L=this.line,lp=e=>(this.V?e.clientY:e.clientX)/z();
  L.addEventListener('pointerdown',e=>{if(h)return;L.setPointerCapture(e.pointerId);this.end();this.slide=this.jump=null;h=this.h={id:e.pointerId,x:lp(e),x0:lp(e),v:0,t:e.timeStamp,far:0};});
  L.addEventListener('pointermove',e=>{if(!h||e.pointerId!==h.id)return;const x=lp(e),dx=x-h.x,dt=Math.max(1,e.timeStamp-h.t);h.far=Math.max(h.far,Math.abs(x-h.x0));if(h.far<6)return;h.v=lerp(h.v,-dx/dt,.5);h.x=x;h.t=e.timeStamp;this.pos=clamp(this.pos-dx/(this.V?56:130),-.25,this.words.length-.75);this.cur=Math.round(clamp(this.pos,0,this.words.length-1));this.kick();});
  const lift=e=>{if(!h||e.pointerId!==h.id)return;const {far,v}=h;h=this.h=null;if(e.type==='pointercancel'){this.slide={to:this.cur};return this.kick();}const b=L.getBoundingClientRect(),x=(this.V?e.clientY-b.top:e.clientX-b.left)/z();
   if(far<6){let i=-1,best=1e9;this.rects.forEach((r,k)=>{const q=x<r.a?r.a-x:x>r.b?x-r.b:0;if(q<best){best=q;i=k;}});this.say('tap option '+this.words[i].name);if(best<16)return this.choose(i);return this.choose(this.cur);}
   const to=clamp(Math.round(this.pos+clamp(v*(this.V?3:1.1),-2,2)),0,this.words.length-1);this.cur=to;this.slide={to};this.kick();};
  L.addEventListener('pointerup',lift);L.addEventListener('pointercancel',lift);}
}
