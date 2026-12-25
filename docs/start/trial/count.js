/* node count.js <dir> : steps against the shortest path, for each way */
const fs=require('fs');let o={};for(const f of fs.readdirSync(process.argv[2]).filter(f=>f.endsWith('.json'))){const r=JSON.parse(fs.readFileSync(process.argv[2]+'/'+f)).filter(Boolean);const w=r[0].way;
/* a wrong tap: a tap that hit nothing, or one whose effect is not on the way (more taps than the shortest path; a second pull of the same slider is not wrong) */
const pulls=t=>{const s=t.path.filter(p=>p[0]==='drag'||/tap slider/.test(p[p.length-1])).map(p=>(p[p.length-1].match(/slider ([^>]*)/)||[])[1]);return s.length-new Set(s).size;};
const free=t=>t.path.filter(p=>(t.task===7&&/play esc|stop esc/.test(p[p.length-1]))||(t.task===9&&/tap ok/.test(p[p.length-1]))).length;
const x=r.map(t=>({t:t.task,ok:t.ok,said:t.said,steps:t.steps,best:t.best,again:pulls(t),wrong:Math.max(0,t.steps-pulls(t)-free(t)-t.best)}));const S=k=>x.reduce((a,b)=>a+ +b[k],0);o[w]={done:S('ok'),steps:S('steps'),best:S('best'),wrong:S('wrong'),again:S('again'),tasks:x};
if(process.argv[3])for(const t of r)if(t.steps>t.best||!t.ok)console.log(w,t.task,t.ok,t.steps+'/'+t.best,'\n   '+t.path.map(p=>p.slice(0,-1).join(' ')+' ['+p[p.length-1]+']').join('\n   '));}
for(const w of Object.keys(o).sort())console.log(w,JSON.stringify({...o[w],tasks:undefined}),o[w].tasks.map(t=>`${t.t}:${t.ok?'':'FAIL '}${t.wrong}`).join(' '));
