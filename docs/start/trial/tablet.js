/* The tablet on its side: the work fills the left; everything for the thumb stands at one edge. Same model, same controls. */
const REACH={r:330,cm:6.3};/* an estimate: 330 px at 132 px an inch, from the middle of the edge */
class Tablet extends Phone{
 get tablet(){return true;}
 surface(){const a=this.cur,v=this.s.view;return ['rdr','grv','esc'].includes(a)||(a==='video'&&v==='Time');}
 render(){if(this.isSimple()&&this.sheet!=='menu')return this.renderSimple();const r=this.root,a=this.app,s=this.s;r.replaceChildren();r.className='ph tab'+(this.left?' left':'');r.dataset.way=this.way;if(s.open||s.part)s.shut=false;const adv=this.way==='A'&&s.adv;
  if(!s.shut&&!s.open&&!(this.way==='C'&&s.part))s.open=a.id==='fnt'||a.id==='rstr'?(adv?a.sections[0]:a.settings[0][0]):'View';
  const vp=el('div','vp'),cv=el('canvas');vp.append(cv);this.cv=cv;this.vp=vp;this.mini=null;this.touch(cv);r.append(vp);
  this.marks=this.way==='C'&&s.adv;if(this.marks)(a.parts[s.view]||[]).forEach(([n,x,y])=>{const b=this.btn('mark'+(s.part===n?' on':''),n,'part '+n,()=>{s.part=n;s.open=null;s.tab=null;this.render();});b.style.left=x+'%';b.style.top=y+'%';vp.append(b);});
  const hand=el('div','hand'),top=el('div','top');top.append(this.btn('name',a.id,'name',()=>{this.sheet='menu';this.render();}),this.btn('exp','Full','Full',()=>this.full()),this.btn('exp','Export','Export',()=>{this.sheet='export';if(a.id==='rstr')a.by['Export/Formats, one or more'].v=[a.by['Format/Format'].v];this.render();}));hand.append(top);
  const mid=el('div','mid');if(s.from){const f=el('div','from',s.from);f.append(this.btn('','OK','ok',()=>{s.from='';this.render();}));mid.append(f);}const cs=this.cards();if(!s.shut)mid.append(s.open==='View'?this.viewPanel():cs&&cs.length?this.panel(cs):s.open==='Lock'?this.tray('Lock',a.lock.list):this.tray(s.open,this.simple(s.open)));hand.append(mid);
  const rail=el('div','rail');
  const up=el('div','upper');rail.append(up);if(this.way!=='B'){const b=this.btn('adv'+(s.adv?' on':''),undefined,'Advanced',()=>{const was=s.open;if(this.way==='A'&&s.adv)return this.toSimple();s.adv=!s.adv;s.part=null;s.tab=null;s.shut=false;s.open=was==='View'?'View':this.way==='A'&&s.adv?this.sectionOf(was):null;this.render();});b.append(el('span','','Advanced'),el('small','',s.adv?'On':'Off'));b.setAttribute('aria-pressed',!!s.adv);this.sw=b;}else this.sw=null;
  const st=el('div','strip');const item=(n,lab,val)=>{const on=s.open===n&&!s.part,b=this.btn(on?'on':'',undefined,'strip '+n,()=>{s.shut=on;s.open=on?null:n;s.part=null;s.tab=null;this.render();});b.append(el('span','',lab));if(val!==undefined)b.append(el('small','',val));b.setAttribute('aria-expanded',on);st.append(b);};
  if(a.views)item('View','View',s.view);(adv?a.sections:a.settings.map(x=>x[0])).forEach(n=>item(n,adv?n:this.label(n),adv?undefined:this.brief(n)));up.append(st);if(this.sw)up.append(this.sw);
  const ac=el('div','act');ac.append(this.btn('main'+(s.on?' run':''),s.on?a.main.on:a.main.off,'main',()=>this.main()));
  if(a.second)ac.append(this.btn(s.open==='Lock'&&a.second==='Lock'?'on':'',a.second+(a.second==='Lock'&&a.lock.list[0].v.length?' '+a.lock.list[0].v.length:''),'second '+a.second,()=>this.second()));
  if(a.id!=='esc')ac.append(this.btn('','Undo','Undo',()=>this.undo()));
  if(a.keep)ac.append(this.btn(s.rec?'on':'',a.keep+(s.kept?' '+s.kept:''),'Keep',()=>{this.keepIt();this.render();}));rail.append(ac);
  if(!s.shut)r.append(hand);r.append(rail);if(this.te)r.append(this.te);if(this.sheet)r.append(this.sheet==='menu'?this.menu():this.sheet==='text'?this.textSheet():this.exportSheet());this.frame(true);}
 briefs(){const l=[...this.root.querySelectorAll('.rail .strip button small')];if(!(this.way==='A'&&this.s.adv))l.slice(this.app.views?1:0).forEach((e,i)=>e.textContent=this.brief(this.app.settings[i][0]));}
 /* simple mode on its side: the huge strip upright under the thumb, the options beside it */
 place2(top,vp){const z=el('div','side');z.append(top,this.scale.box,this.actBox);this.root.className='ph tab simple'+(this.left?' left':'');this.root.append(vp,z);this.scale.o.upright=true;if(this.cur==='rdr'){const m=el('div','small2'),c=el('canvas');c.setAttribute('aria-label','The picture again, small, to play with the thumb');m.append(c);this.scale.box.querySelector('.small2')?.remove();this.scale.box.append(m);this.touch(c);this.mini=c;this.small=m;}else{this.small=null;this.scale.box.querySelector('.small2')?.remove();}}
 showSmall(){if(this.small)this.small.style.display=!this.mode&&['View','Points','Notes'].includes(this.scale.word.k)?'':'none';this.frame(true);}
 viewPanel(){const a=this.app,s=this.s,d=el('div','panel view');d.append(this.head('View'));const b=el('div','body');
  const v=el('div','vw');a.views.forEach(n=>v.append(this.btn(n===s.view?'on':'',n,'view '+n,()=>{s.view=n;this.render();})));b.append(v);
  if(this.surface()){const m=el('div','mini'),c=el('canvas');m.append(c);b.append(m);this.mini=c;this.touch(c);const said={rdr:{Rings:'Tap the squares on the rim',Pad:'Slide: up is higher, right is brighter',Bloom:'Choose a stage and a voice'},grv:{Jam:'Tap a lane: on or off. Hold: open it',Song:'Tap a square: on or off',Harmony:'Slide: up is a higher chord'},esc:{Listen:'Tap a field',Play:'Tap a field',Breathe:'Follow the ring'},video:{Time:'Pull a bar'}}[a.id][s.view];
   if(a.id==='rdr'&&s.view==='Bloom')[['Stage','stage',5],['Voice','voice',8]].forEach(([n,k,mx])=>{const w=el('div','c st');const cur=s[k]??(k==='voice'?2:0);w.append(el('span','l',n+' '+(cur+1)));for(const [t,x] of [['Back',-1],['Next',1]])w.append(this.btn('tog',t,n+' '+t,()=>{s[k]=(cur+x+mx)%mx;this.say('direct '+k+' '+s[k]);this.render();}));b.append(w);});
   else b.append(el('p','say',said));}
  d.append(b);return d;}
 menu(){const s=super.menu(),d=s.firstChild,w=el('div','c');w.append(el('span','l','Strip on the left'),this.btn('tog'+(this.left?' on':''),this.left?'On':'Off','left',()=>{this.left=!this.left;this.render();}));d.append(el('h4','','For all apps, on a tablet'),w);return s;}
}
