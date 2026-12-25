/* One frame for all six apps, and three ways to reach the advanced functions. */
const el=(tag,cls,txt,tag2)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;if(tag2){e.dataset.t=tag2;}if(tag==='button')e.type='button';return e;};
const clone=()=>{const o={};for(const [k,a] of Object.entries(APPS)){const by={},m=x=>{const y={...x,v:Array.isArray(x.v)?[...x.v]:x.v};by[x.id]=y;return y;},cs=l=>l.map(c=>({...c,list:c.list.map(m)}));
 o[k]={...a,cards:cs(a.cards),setup:cs(a.setup),lock:a.lock?{...a.lock,list:a.lock.list.map(m)}:null,out:{...a.out,opts:a.out.opts.map(m)},by};}return o;};
class Phone{
 static all=[];
 constructor(root,way,app='rdr',o={}){Phone.all.push(this);this.root=root;this.way=way;this.o=o;this.apps=clone();this.log=[];this.S={};for(const k in this.apps)this.S[k]={view:this.apps[k].views?this.apps[k].views[0]:'',adv:false,open:null,tab:null,deep:{},sel:'Drums',seed:k==='rstr'?3:1,on:false,undo:[],kept:0,t0:0,t:0,trig:[1,0,0,0,0,0,0,0],grid:[[1,1,0,1],[0,1,0,1],[0,1,1,0],[0,1,1,1],[1,1,1,0]],text:window.ENG||typeof ENG!=='undefined'?'Rivers and Paper':'shape',from:'',keeps:[],rings:{},keepS:[],starts:{Title:0,Graphic:0,Paper:0}};
  root.classList.add('ph');this.go(app,true);if(!o.still){const f=()=>{if(!root.isConnected)return;this.frame();this.raf=requestAnimationFrame(f);};f();}}
 get app(){return this.apps[this.cur];} get s(){return this.S[this.cur];}
 get view(){return this.s.view;} get seed(){return this.s.seed;} get on(){return this.s.on;} get trig(){return this.s.trig;} get grid(){return this.s.grid;} get text(){return this.s.text;}
 say(x){this.log.push(x);}
 fpOf(){return this.S.video.fp||{wt:.25,wd:.45,co:.17,se:0,sh:.58,sq:0,sp:.5,xh:.57,as:1.05,ds:.3};}
 go(app,first){this.cur=app;this.sheet=null;if(app==='fnt'&&!this.s.open&&!this.s.seen)this.s.open='Weight';this.s.seen=1;this.say('app '+app);this.render();}
 undoPush(){this.s.undo.push(JSON.stringify([this.s.seed,this.s.text,Object.values(this.app.by).map(x=>[x.id,x.v]),this.s.starts]));if(this.s.undo.length>40)this.s.undo.shift();}
 undo(){const u=this.s.undo.pop();if(!u)return this.toast('Nothing to undo');const [sd,tx,l,st]=JSON.parse(u);this.s.starts=st;this.s.seed=sd;this.s.text=tx;l.forEach(([i,v])=>this.app.by[i].v=v);this.say('undo');this.render();}
 toast(t){const q=this.root.querySelector('.toast');if(q)q.remove();const e=el('div','toast',t);this.te=e;this.root.append(e);clearTimeout(this.tt);this.tt=setTimeout(()=>{e.remove();this.te=null;},2400);}
 tap(e,f){e.addEventListener('click',()=>{this.say('tap '+(e.dataset.t||e.textContent));f();});return e;}
 btn(cls,txt,t,f){return this.tap(el('button',cls,txt,t),f);}
 set(x,v,quiet){x.v=v;if(x.id==='Start/Layer')this.app.by['Start/Start later'].v=this.s.starts[v];if(x.id==='Drums Kick/Kick pad')this.app.by['Drums Kick/Kick length'].v=v[0];this.say('set '+this.cur+' '+x.id+' = '+JSON.stringify(v));if(!quiet)this.render();}
 /* ---- what is open ---- */
 cards(){const l=this.cards0();return l&&l.filter(c=>!c.when||this.app.by[c.when[0]].v===c.when[1]);}
 cards0(){const a=this.app,s=this.s;if(this.way==='A'&&s.adv)return s.open?a.cards.filter(c=>c.a===s.open):[];if(this.way==='C'&&s.adv&&s.part)return a.cards.filter(c=>inPart(c,s.part));
  if(this.way==='B'&&s.open&&s.deep[s.open]){return this.under(s.open);}return null;}
 under(n){const a=this.app,s=this.s,slot=s.view==='Bloom'&&(n==='Notes'||n==='Chords')?n+'@Bloom':n;let l=a.cards.filter(c=>c.b===slot&&(!c.when||a.by[c.when[0]].v===c.when[1]));if(a.sel&&n===a.sel.setting)l=l.filter(c=>c.a===s.sel);return l;}
 sectionOf(n){const a=this.app;if(!n)return a.sections[0];const l=this.under(n);return l.length?l[0].a:a.sections[0];}
 deeper(n){const s=this.s,shown=new Set(this.simple(n).map(x=>x.id)),l=this.under(n).filter(c=>c.list.some(x=>!shown.has(x.id)));if(!l.length)return null;const d=el('div','deeper');d.append(el('span','','Advanced'));l.forEach(c=>d.append(this.btn('',this.short(c,n),'deeper '+c.name,()=>{if(this.way==='A'){s.adv=true;s.open=c.a;}else if(this.way==='B')s.deep[n]=true;else{s.adv=true;s.part=(this.app.parts[s.view].find(p=>inPart(c,p[0]))||[])[0];s.open=null;if(!s.part){s.view=Object.keys(this.app.parts).find(v=>(s.part=(this.app.parts[v].find(p=>inPart(c,p[0]))||[])[0]));}}s.tab=c.name;this.render();})));return d;}
 short(c,name){if(c.alias)return c.alias;const n=c.name.replace(name+' ','').replace(/^(Drums|Bass|Synth|Layer [12]) /,'');return n[0].toUpperCase()+n.slice(1);}
 simple(name){const a=this.app,s=this.s;if(a.sel&&name===a.sel.setting)return a.sel.simple[s.sel].map(i=>a.by[s.sel+' '+i]);const q=a.settings.find(x=>x[0]===name),ids=(q[2]&&q[2][s.view])||q[1];return ids.map(i=>a.by[i]);}
 render(){const r=this.root,a=this.app,s=this.s;r.replaceChildren();r.dataset.way=this.way;
  /* top */
  const top=el('div','top');top.append(this.btn('name',a.id,'name',()=>{this.sheet=this.sheet==='menu'?null:'menu';this.render();}));
  if(this.way!=='B'){const sw=el('div','sw');for(const [i,m] of ['Simple','Advanced'].entries()){const b=this.btn(+s.adv===i?'on':'',m,m,()=>{if(this.way==='A'&&!i)return this.toSimple();s.adv=!!i;s.part=null;s.tab=null;s.open=i&&this.way==='A'?this.sectionOf(s.open):null;this.render();});b.setAttribute('aria-pressed',+s.adv===i);sw.append(b);}top.append(sw);}else top.append(el('div','gap'));
  top.append(this.btn('exp','Export','Export',()=>{this.sheet='export';if(a.id==='rstr')a.by['Export/Formats, one or more'].v=[a.by['Format/Format'].v];this.render();}));r.append(top);
  if(a.views){const v=el('div','views');v.setAttribute('role','radiogroup');a.views.forEach(n=>{const b=this.btn(n===s.view?'on':'',n,'view '+n,()=>{s.view=n;s.tab=null;if(this.way==='C'&&s.part&&!a.parts[n].some(p=>p[0]===s.part))s.part=null;this.render();});v.append(b);});if(a.id!=='esc')v.append(this.btn('full','Full','Full',()=>this.full()));r.append(v);}
  /* viewport */
  const vp=el('div','vp'),cv=el('canvas');vp.append(cv);r.append(vp);this.cv=cv;this.vp=vp;this.touch(cv);
  if(s.from){const f=el('div','from',s.from);f.append(this.btn('','OK','ok',()=>{s.from='';this.render();}));vp.append(f);}
  this.marks=this.way==='C'&&s.adv;
  if(this.marks)(a.parts[s.view]||[]).forEach(([n,x,y])=>{if(s.part&&s.part!==n)return;const b=this.btn('mark'+(s.part===n?' on':''),n,'part '+n,()=>{s.part=s.part===n?null:n;s.open=null;s.tab=null;this.render();});b.style.left=x+'%';b.style.top=y+'%';vp.append(b);});
  /* panel */
  const cs=this.cards();if(cs&&cs.length)r.append(this.panel(cs));else if(s.open==='Lock')r.append(this.tray('Lock',a.lock.list));else if(s.open&&!(this.way==='A'&&s.adv))r.append(this.tray(s.open,this.simple(s.open)));
  /* strip */
  const st=el('div','strip'),adv=this.way==='A'&&s.adv,names=adv?a.sections:a.settings.map(x=>x[0]);
  names.forEach(n=>{const q=a.settings.find(x=>x[0]===n),lab=!adv&&q&&q[3]&&q[3][s.view]||n;const on=s.open===n&&!(this.way==='C'&&s.part),b=this.btn(on?'on':'',undefined,'strip '+n,()=>{s.open=on?null:n;s.part=null;s.tab=null;this.render();});b.append(el('span','',lab));if(!adv)b.append(el('small','',this.brief(n)));b.setAttribute('aria-expanded',on);st.append(b);});st.classList.toggle('adv',adv);r.append(st);
  /* act */
  const ac=el('div','act');if(a.id!=='esc'){const u=this.btn('',"Undo",'Undo',()=>this.undo());ac.append(u);}
  ac.append(this.btn('main'+(s.on?' run':''),s.on?a.main.on:a.main.off,'main',()=>this.main()));
  if(a.second)ac.append(this.btn(s.open==='Lock'&&a.second==='Lock'?'on':'',a.second+(a.second==='Lock'&&a.lock.list[0].v.length?' '+a.lock.list[0].v.length:''),'second '+a.second,()=>this.second()));
  if(a.keep)ac.append(this.btn(s.rec?'on':'',a.keep+(s.kept?' '+s.kept:''),'Keep',()=>{this.keepIt();this.render();}));r.append(ac);
  if(this.te)r.append(this.te);if(this.sheet&&this.sheet!=='text')r.append(this.sheet==='menu'?this.menu():this.exportSheet());
  this.frame(true);}
 brief(n){const a=this.app;if(a.sel&&n===a.sel.setting)return '5';const x=this.simple(n)[0];if(!x||n==='Words')return '';const f=this.fmt(x);return String(f).split(',')[0];}
 fmt(x){return x.k==='r'?x.show?x.show(x.v):x.v+(x.u||''):x.k==='s'?(x.v?'On':'Off'):x.k==='m'?(x.act?'':x.v.length||'None'):x.k==='t'?x.v:x.v??'';}
 head(title,right){const h=el('div','ph-h');h.append(el('b','',title));if(right)h.append(right);h.append(this.btn('x','Close','Close',()=>{this.s.open=null;this.s.part=null;this.render();}));return h;}
 deepSwitch(name){const s=this.s,d=el('div','sw');['Simple','Advanced'].forEach((m,i)=>d.append(this.btn(+!!s.deep[name]===i?'on':'',m,m+' of '+name,()=>{s.deep[name]=!!i;s.tab=null;this.render();})));return d;}
 selRow(){const a=this.app,s=this.s,d=el('div','tabs');a.sel.names.forEach(n=>d.append(this.btn(s.sel===n?'on':'',n,'inst '+n,()=>{const keep=s.tab&&s.tab.replace(s.sel,n);s.sel=n;s.tab=keep&&a.cards.some(c=>c.name===keep)?keep:null;this.render();})));return d;}
 tray(name,list){const a=this.app,s=this.s,d=el('div','panel tray'),can=this.way==='B'&&name!=='Lock'&&this.under(name).length;d.append(this.head(this.label(name),can?this.deepSwitch(name):null));if(a.sel&&name===a.sel.setting)d.append(this.selRow());const b=el('div','body');list.forEach(x=>b.append(this.ctl(x)));d.append(b);if(name!=='Lock'){const m=this.deeper(name);if(m)d.append(m);}return d;}
 label(n){const q=this.app.settings.find(x=>x[0]===n);return q&&q[3]&&q[3][this.s.view]||n;}
 panel(cs){const a=this.app,s=this.s,d=el('div','panel deep'),name=this.way==='C'?s.part:s.open;d.append(this.head(this.way==='B'?this.label(name):name,this.way==='B'?this.deepSwitch(name):null));
  if(this.way==='B'&&a.sel&&name===a.sel.setting)d.append(this.selRow());
  let cur=cs.find(c=>c.name===s.tab);if(!cur){cur=(a.id==='rdr'&&s.view==='Bloom'&&cs.find(c=>c.name==='Stages'))||(a.id==='esc'&&s.view==='Breathe'&&cs.find(c=>c.name==='Breath'))||cs[0];}
  if(cs.length>1){const t=el('div','tabs');cs.forEach(c=>{t.append(this.btn(c===cur?'on':'',this.short(c,name),'tab '+c.name,()=>{s.tab=c.name;this.render();}));});d.append(t);}
  const b=el('div','body');b.dataset.n=cur.list.length;cur.list.forEach(x=>b.append(this.ctl(x)));d.append(b);return d;}
 /* ---- controls ---- */
 ctl(x){const w=el('div','c c-'+x.k+(x.half?' half':'')+(x.opts&&x.opts.length>4?' long':''));const lab=el('span','l',x.l);
  if(x.k==='r'){w.append(lab);const tr=el('div','tr',undefined,'slider '+x.l),fill=el('i'),kn=el('u');tr.append(fill,kn);tr.setAttribute('role','slider');tr.tabIndex=0;tr.setAttribute('aria-label',x.l);const out=el('span','v');
   const show=()=>{const q=(x.v-x.min)/(x.max-x.min)*100;fill.style.width=q+'%';kn.style.left=q+'%';out.textContent=x.show?x.show(x.v):x.v+x.u;tr.setAttribute('aria-valuenow',x.v);};show();
   let sx,sv,mv;tr.addEventListener('pointerdown',e=>{tr.setPointerCapture(e.pointerId);sx=e.clientX;sv=x.v;mv=0;this.undoPush();});
   tr.addEventListener('pointermove',e=>{if(sx===undefined)return;const d=(e.clientX-sx)/this.zoom();if(Math.abs(d)>4)mv=1;if(mv){x.v=Math.max(x.min,Math.min(x.max,Math.round(sv+d/tr.clientWidth*(x.max-x.min))));show();this.link(x);}});
   const up=e=>{if(sx===undefined)return;if(!mv){const b=tr.getBoundingClientRect();x.v=Math.max(x.min,Math.min(x.max,Math.round(x.min+(e.clientX-b.left)/b.width*(x.max-x.min))));show();}sx=undefined;this.say('tap slider '+x.l);this.set(x,x.v,1);this.briefs();this.link(x);};tr.addEventListener('pointerup',up);tr.addEventListener('pointercancel',()=>{sx=undefined;});
   tr.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();this.undoPush();x.v=Math.max(x.min,Math.min(x.max,x.v+d));show();this.set(x,x.v,1);this.briefs();}});
   w.append(tr,out);if(x.hint)w.append(el('small','hint',x.hint));}
  else if(x.k==='c'||x.k==='m'){w.append(lab);const g=el('div','chips'+(x.small?' small':''));x.opts.forEach(o=>{const on=x.k==='c'?x.v===o:x.v.includes(o),b=this.btn(on&&!x.act?'on':'',o,x.l+': '+o,()=>{this.undoPush();if(x.act||x.knobs){this.say('act '+this.cur+' '+x.id+' '+o);if(o==='Dice'||o==='Next'||o==='Previous'||o==='New idea'||o==='New crop'){this.s.seed++;}this.toast(o+(x.act?': done':': a knob here'));this.render();}else this.set(x,x.k==='c'?o:on?x.v.filter(q=>q!==o):[...x.v,o]);});if(x.k==='c')b.setAttribute('aria-pressed',on);g.append(b);});w.append(g);}
  else if(x.k==='s'){w.append(lab,this.btn('tog'+(x.v?' on':''),x.v?'On':'Off',x.l,()=>{this.undoPush();this.set(x,!x.v);}));}
  else if(x.k==='b'){w.append(this.btn('wide',x.l,x.l,()=>{this.say('act '+this.cur+' '+x.id);this.toast(x.l+': done');}));}
  else if(x.k==='t'){w.append(lab);const i=el('input');i.value=x.v;i.setAttribute('aria-label',x.l);i.dataset.t='text '+x.l;i.addEventListener('input',()=>{x.v=i.value;this.say('set '+this.cur+' '+x.id);});w.append(i);}
  else if(x.k==='g'){const g=el('div','steps');x.v.forEach((v,i)=>g.append(this.btn(v?'on':'',String(i+1),'step '+(i+1),()=>{this.undoPush();x.v[i]=+!x.v[i];this.set(x,x.v);})));w.append(g);}
  else if(x.k==='xy'){w.append(lab);const q=el('div','xy',undefined,x.l),k=el('u');q.append(k,el('small','',x.y+' up, '+x.x+' across'));const pos=()=>{k.style.left=x.v[0]+'%';k.style.bottom=x.v[1]+'%';};pos();const mv=e=>{if(e.type==='pointermove'&&!e.buttons)return;const b=q.getBoundingClientRect(),c=z=>Math.round(Math.max(0,Math.min(100,z)));x.v=[c((e.clientX-b.left)/b.width*100),c((b.bottom-e.clientY)/b.height*100)];pos();};q.addEventListener('pointerdown',e=>{q.setPointerCapture(e.pointerId);mv(e);});q.addEventListener('pointermove',mv);q.addEventListener('pointerup',()=>this.set(x,x.v));w.append(q);}
  return w;}
 /* one value that shows in two places */
 link(x){const b=this.app.by;if(x.id==='Drums Kick/Kick length'){b['Drums Kick/Kick pad'].v[0]=x.v;const u=this.root.querySelector('.xy u');if(u)u.style.left=x.v+'%';}if(x.id==='Start/Start later')this.s.starts[b['Start/Layer'].v]=x.v;this.frame(true);}
 zoom(){return this.root.getBoundingClientRect().width/this.root.offsetWidth||1;}
 briefs(){if(this.way==='A'&&this.s.adv)return;[...this.root.querySelectorAll('.strip button small')].forEach((e,i)=>e.textContent=this.brief(this.app.settings[i][0]));}
 /* ---- acts ---- */
 main(){const s=this.s,a=this.app;if(a.id==='rstr'){this.undoPush();s.seed++;return this.render();}if(a.id==='fnt'){this.sheet='text';this.render();const f=this.root.querySelector('.sheet input');f&&f.focus();return;}s.on=!s.on;s.t0=performance.now();this.say((s.on?'play ':'stop ')+a.id);this.render();}
 second(){const s=this.s,a=this.app;if(a.second==='Lock'){s.open=s.open==='Lock'?null:'Lock';s.part=null;return this.render();}if(a.second==='See')return this.full();this.undoPush();if(a.second==='Drop')this.toast(s.on?'Drop: in 8 bars':'Press Play first');else s.seed++;this.render();}
 full(){this.say('full '+this.cur);this.root.classList.add('isfull');const b=this.btn('back','Back','Back',()=>{this.root.classList.remove('isfull');b.remove();this.frame(true);});this.root.append(b);this.frame(true);}
 menu(){const a=this.app,d=el('div','sheet'),h=el('div','ph-h');h.append(el('b','','All apps'),this.btn('x','Close','Close',()=>{this.sheet=null;this.render();}));d.append(h);const g=el('div','apps');for(const k in this.apps)g.append((()=>{const b=this.btn(k===a.id?'on':'',undefined,'go '+k,()=>this.go(k));b.append(el('b','',k),el('small','',this.apps[k].does));return b;})());d.append(g);
  a.setup.forEach(c=>{d.append(el('h4','',a.id+' only'));c.list.forEach(x=>d.append(this.ctl(x)));});return this.scrim(d);}
 exportSheet(){const a=this.app,d=el('div','sheet'),h=el('div','ph-h');h.append(el('b','','Export'),this.btn('x','Close','Close',()=>{this.sheet=null;this.render();}));d.append(h,el('p','',a.out.file));a.out.opts.forEach(x=>d.append(this.ctl(x)));
  const r=el('div','two');r.append(this.btn('main','Save','Save',()=>{this.say('save '+a.id+' '+JSON.stringify(a.out.opts.map(o=>[o.l,o.v])));this.sheet=null;this.toast('Saved');this.render();}),this.btn('','Share','Share',()=>{this.say('share '+a.id);this.sheet=null;this.toast('Shared');this.render();}));d.append(r);
  if(a.out.to.length){d.append(el('h4','','Use it in'));const q=el('div','two');a.out.to.forEach(k=>q.append(this.btn('',k,'send '+k,()=>{this.sheet=null;this.send(k);})));d.append(q);}return this.scrim(d);}
 scrim(d){const s=el('div','scrim');s.addEventListener('click',e=>{if(e.target===s){this.say('tap outside');this.sheet=null;this.render();}});s.append(d);return s;}
 textSheet(){const s=this.s,d=el('div','sheet'),h=el('div','ph-h');h.append(el('b','','Your text'),this.btn('x','Done','Done',()=>{this.sheet=null;this.render();}));const i=el('input');i.value=s.text;i.setAttribute('aria-label','Your text');i.addEventListener('input',()=>{s.text=i.value||' ';this.frame(true);});const w=el('div','c c-t');w.append(i);d.append(h,w,el('p','','The word follows as you write.'));return this.scrim(d);}
 touch(cv){const at=e=>{const b=cv.getBoundingClientRect(),z=this.zoom();return [(e.clientX-b.left)/z,(e.clientY-b.top)/z,b.width/z,b.height/z];};
  const drag=()=>(this.cur==='rdr'&&this.view==='Pad')||(this.cur==='grv'&&this.view==='Harmony');
  cv.addEventListener('pointerdown',e=>{const [x,y,w,h]=at(e),s=this.s;this.say('tap work '+this.cur);if(drag()){cv.setPointerCapture(e.pointerId);this.fn=[x/w,y/h];return;}
   if(this.way==='C'&&!s.adv&&['rstr','fnt','video'].includes(this.cur)&&s.view!=='Time'&&s.view!=='Kept')this.toast('Advanced shows the parts to tap');
   if(this.cur==='video'&&s.view==='Time'){const i=Math.floor((y/h-.14)/.19+.02),L=['Paper','Graphic','Title'][i];if(L){cv.setPointerCapture(e.pointerId);this.undoPush();const b=this.app.by;b['Start/Layer'].v=L;b['Start/Start later'].v=s.starts[L];this.bar=[L,x,s.starts[L],w];}return;}
   if(this.cur==='rdr'&&s.view==='Rings'){const R=Math.min(w,h)/2-16;for(let i=0;i<8;i++){const a=i/8*TAU-Math.PI/2;if(Math.hypot(x-w/2-Math.cos(a)*R,y-h/2-Math.sin(a)*R)<24)s.trig[i]=+!s.trig[i];}}
   if(this.cur==='esc'&&s.view!=='Breathe')panFields(w,h).forEach(([a,b,r],i)=>{if(Math.hypot(x-a,y-b)<Math.max(r,24)){this.tapF=i;setTimeout(()=>{this.tapF=null;this.frame(true);},300);}});
   if(this.cur==='grv'){const top=h*.1,i=Math.floor((y-top)/((h-top-6)/5)),I=['Drums Beat/On','Bass Rhythm/On','Synth Rhythm/On','Layer 1 Notes/On','Layer 2 Notes/On'];if(I[i]){if(s.view==='Jam'){const nm=I[i].replace(/ (Beat|Rhythm|Notes)\/On/,'');this.hold=setTimeout(()=>{this.hold=null;s.sel=nm;s.tab=null;if(this.way==='A'){s.adv=true;s.hi=null;s.open=nm;this.root.classList.remove('simple');}else if(this.way==='C'&&s.adv){s.part=nm;s.open=null;}else s.open='Parts';this.say('hold '+nm);this.render();},450);this.lane=()=>{this.set(this.app.by[I[i]],!this.app.by[I[i]].v,1);s.sel=nm;this.toast(nm+(this.app.by[I[i]].v?' on':' off')+'. Hold to open it');this.render();};}else{const L=w*.24,k=Math.floor((x-L-8)/((w-L-14)/4));if(k>=0&&k<4){s.grid[i][k]=+!s.grid[i][k];this.say('cell '+i+' '+k);}}}}
   this.frame(true);});
  cv.addEventListener('pointermove',e=>{if(this.bar){const [L,x0,v0,w]=this.bar,v=Math.max(0,Math.min(16,Math.round(v0+(at(e)[0]-x0)/(w-24)*20)));this.s.starts[L]=v;this.app.by['Start/Start later'].v=v;this.frame(true);return;}if(this.fn&&drag()){const q=at(e);this.fn=[q[0]/q[2],q[1]/q[3]];this.frame(true);}});const up=()=>{this.fn=null;if(this.hold){clearTimeout(this.hold);this.hold=null;this.lane&&this.lane();}this.lane=null;if(this.bar){this.say('set video Start/Start later = '+this.app.by['Start/Start later'].v);this.bar=null;this.render();}this.frame(true);};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{clearTimeout(this.hold);this.hold=this.lane=this.bar=null;up();});cv.style.touchAction=drag()||(this.cur==='video'&&this.view==='Time')?'none':'pan-y';}
 frame(force){if(!force&&!this.s.on)return;const now=performance.now();if(this.s.on)this.s.t+=Math.min(.1,(now-(this.last||now))/1000);this.last=now;this.paint(this.cv);if(this.mini&&this.mini.isConnected)this.paint(this.mini);}
 paint(cv){if(!cv)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const d=Math.min(2,window.devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);}const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);this.finger=this.fn&&[this.fn[0]*w,this.fn[1]*h];DRAW[this.cur](this,g,w,h,this.s.t);}
}
const _r=Phone.prototype.render;Phone.prototype.render=function(){_r.call(this);if(this.sheet==='text')this.root.append(this.textSheet());};
